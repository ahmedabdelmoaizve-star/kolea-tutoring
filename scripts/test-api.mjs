const BASE = process.env.BASE || "http://localhost:3000";
let cookies = {};

async function request(path, init = {}) {
  const headers = new Headers(init.headers || {});
  if (cookies) headers.set("cookie", Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join("; "));
  const res = await fetch(BASE + path, { ...init, headers, redirect: "manual" });
  const set = res.headers.getSetCookie?.() || [];
  for (const c of set) {
    const [kv] = c.split(";");
    const idx = kv.indexOf("=");
    cookies[kv.slice(0, idx)] = kv.slice(idx + 1);
  }
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = text; }
  return { status: res.status, body, headers: res.headers };
}

function assert(cond, msg) {
  if (!cond) {
    console.error("FAIL:", msg);
    process.exit(1);
  }
  console.log("PASS:", msg);
}

async function main() {
  // subjects
  let r = await request("/api/subjects");
  assert(r.status === 200 && r.body.subjects.length === 7, "7 subjects available");
  const subjects = r.body.subjects;
  const analyse = subjects.find(s => s.slug === "analyse");
  const algebre = subjects.find(s => s.slug === "algebre");

  const stamp = Date.now();
  // student registration
  let fd = new FormData();
  fd.append("role", "STUDENT");
  fd.append("firstName", "Test");
  fd.append("lastName", "Student");
  fd.append("dateOfBirth", "2003-05-12");
  fd.append("institution", "École Nationale Supérieure de Management (ENSM)");
  fd.append("academicYear", "2 PREPA");
  fd.append("email", `stu${stamp}@test.dz`);
  fd.append("password", "Password123");
  r = await request("/api/auth/register", { method: "POST", body: fd });
  assert(r.status === 200 && r.body.ok, "student registration");
  r = await request("/api/auth/me");
  assert(r.body.user?.role === "STUDENT", "student session and dashboard access");

  // list teachers as student
  r = await request("/api/student/teachers");
  assert(r.status === 200 && Array.isArray(r.body.teachers), "student can list teachers");

  cookies = {};
  // teacher registration
  fd = new FormData();
  fd.append("role", "TEACHER");
  fd.append("firstName", "Test");
  fd.append("lastName", "Teacher");
  fd.append("dateOfBirth", "1998-03-10");
  fd.append("institution", "École Nationale Supérieure de Management (ENSM)");
  fd.append("academicYear", "1 MASTER");
  fd.append("email", `tea${stamp}@test.dz`);
  fd.append("password", "Password123");
  fd.append("subjects", analyse.id);
  fd.append("subjects", algebre.id);
  fd.append("transcript", new Blob(["%PDF-1.4 test transcript"], { type: "application/pdf" }), "releve.pdf");
  r = await request("/api/auth/register", { method: "POST", body: fd });
  assert(r.status === 200 && r.body.pending === true, "teacher registration is pending");

  // pending teacher cannot login
  fd = new FormData();
  r = await request("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: `tea${stamp}@test.dz`, password: "Password123" }),
  });
  assert(r.status === 403 && r.body.error === "PENDING", "pending teacher cannot login");

  // admin login
  cookies = {};
  r = await request("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "admin@kolea.dz", password: "Admin@12345" }),
  });
  assert(r.status === 200 && r.body.role === "ADMIN", "admin login");
  r = await request("/api/admin/stats");
  assert(r.status === 200 && r.body.stats.pendingTeachers >= 1, "admin sees pending teacher requests");
  const pendingUser = r.body.pendingList.find(u => u.email === `tea${stamp}@test.dz`);
  assert(!!pendingUser, "admin sees the created teacher request");
  assert(pendingUser.teacherProfile.transcripts.length >= 2, "transcripts linked to teacher request");

  // approve teacher
  r = await request(`/api/admin/teachers/${pendingUser.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "approve" }),
  });
  assert(r.status === 200 && r.body.ok, "admin approves teacher");

  // teacher login + profile + ad
  cookies = {};
  r = await request("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: `tea${stamp}@test.dz`, password: "Password123" }),
  });
  assert(r.status === 200 && r.body.redirect === "/dashboard/teacher", "approved teacher login");
  r = await request("/api/teacher/profile");
  assert(r.status === 200 && r.body.profile.user.status === "APPROVED", "teacher profile access");
  r = await request("/api/teacher/ads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      subjectId: analyse.id,
      title: "Initiation à l'analyse",
      description: "Cours d'analyse pour étudiants de L1/L2.",
      method: "Visio",
      availability: "Week-end",
      contactInfo: "whatsapp",
    }),
  });
  assert(r.status === 200 && r.body.ad, "approved teacher publishes ad");
  const adId = r.body.ad.id;

  // teacher cannot publish ad for a subject they don't teach
  const stats = subjects.find(s => s.slug === "statistiques");
  r = await request("/api/teacher/ads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ subjectId: stats.id, description: "not allowed" }),
  });
  assert(r.status === 400 && r.body.error === "SUBJECT_NOT_ALLOWED", "teacher cannot advertise a non-qualified subject");

  // student sees teacher after approval
  cookies = {};
  r = await request("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: `stu${stamp}@test.dz`, password: "Password123" }),
  });
  assert(r.status === 200, "student login again");
  r = await request(`/api/student/teachers?subject=${analyse.id}`);
  assert(r.body.teachers.some(t => t.firstName === "Test" && t.lastName === "Teacher"), "student finds approved teacher by subject");
  const teacher = r.body.teachers.find(t => t.firstName === "Test" && t.lastName === "Teacher");
  r = await request(`/api/teachers/${teacher.id}`);
  assert(r.status === 200 && r.body.teacher.advertisements.length >= 1, "public teacher profile shows ad");

  console.log("\nALL TESTS PASSED");
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
