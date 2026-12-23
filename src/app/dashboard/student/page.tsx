"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/components/DashboardShell";
import { useI18n } from "@/lib/i18n";
import { INSTITUTIONS } from "@/lib/constants";
import { StudentTransactionsPanel } from "@/components/dashboard/StudentTransactionsPanel";
import { StudentLiveLessonsPanel } from "@/components/dashboard/StudentLiveLessonsPanel";

type Subject = { id: string; slug: string; nameFr: string; nameAr: string };
type Teacher = {
  id: string;
  firstName: string;
  lastName: string;
  institution: string;
  academicYear: string;
  photoUrl?: string | null;
  bio?: string | null;
  experience?: string | null;
  subjects: { subject: Subject }[];
  advertisements: { id: string; description: string; subject: Subject }[];
  socialAccounts: { platform: string; url: string }[];
};

export default function StudentDashboard() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [institution, setInstitution] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [bookings, setBookings] = useState<any[]>([]);
  const [bookingMsg, setBookingMsg] = useState<string | null>(null);
  const [passit, setPassit] = useState<{ myOffers: number; myRequests: number; unread: number; saved: number }>({ myOffers: 0, myRequests: 0, unread: 0, saved: 0 });

  async function loadBookings() {
    const r = await fetch("/api/bookings").then(r=>r.json()).catch(()=>({bookings:[]}));
    setBookings(r.bookings || []);
  }

  async function loadPassIt() {
    const [mine, wants, notif, saved] = await Promise.all([
      fetch("/api/passit/materials?mine=true").then(r=>r.json()).catch(()=>({materials:[]})),
      fetch("/api/passit/wants?mine=true").then(r=>r.json()).catch(()=>({wants:[]})),
      fetch("/api/passit/notifications").then(r=>r.json()).catch(()=>({unreadMessages:0})),
      fetch("/api/passit/saved").then(r=>r.json()).catch(()=>({savedIds:[]})),
    ]);
    setPassit({
      myOffers: (mine.materials || []).filter((m:any)=>m.status !== "REMOVED").length,
      myRequests: (wants.wants || []).filter((w:any)=>w.status !== "REMOVED").length,
      unread: notif.unreadMessages || 0,
      saved: (saved.savedIds || []).length,
    });
  }

  useEffect(() => {
    fetch("/api/auth/me").then(r => r.json()).then(d => {
      const p = d.user?.studentProfile;
      if (p) setName(p.firstName);
    }).catch(() => {});
    fetch("/api/subjects").then(r => r.json()).then(d => setSubjects(d.subjects || []));
    loadBookings();
    loadPassIt();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (selected.length === 1) params.set("subject", selected[0]);
    if (institution) params.set("institution", institution);
    if (q.trim()) params.set("q", q.trim());
    setLoading(true);
    fetch(`/api/student/teachers?${params.toString()}`)
      .then(r => r.json())
      .then(d => setTeachers(d.teachers || []))
      .finally(() => setLoading(false));
  }, [selected, institution, q]);

  const filtered = useMemo(() => {
    if (selected.length <= 1) return teachers;
    return teachers.filter(tch => selected.every(sid => tch.subjects.some(s => s.subject.id === sid)));
  }, [teachers, selected]);

  function toggleSubject(id: string) {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  async function cancelBooking(id: string) {
    await fetch(`/api/bookings/${id}`, { method: "PATCH", headers: {"Content-Type":"application/json"}, body: JSON.stringify({ status: "CANCELLED" }) });
    setBookingMsg(t("cancelled"));
    loadBookings();
  }

  function openPassIt() {
    // The /pass-it route always plays the mandatory entrance animation.
    router.push("/pass-it");
  }

  return (
    <DashboardShell role="STUDENT" title={`${t("hello")}${name ? `, ${name}` : ""}`} subtitle={t("studentDashboardDesc")}>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <aside className="card p-5 lg:col-span-1 h-fit reveal">
          <h2 className="font-bold text-[#1f3e34] mb-1">{t("chooseSubject")}</h2>
          <p className="text-xs text-[#6a7d76] mb-4">{t("chooseSubjectDesc")}</p>
          <div className="space-y-2">
            {subjects.map(s => (
              <label key={s.id} className="flex items-center gap-2 text-sm text-[#2f433d] cursor-pointer">
                <input type="checkbox" className="accent-[#1f5f4a]" checked={selected.includes(s.id)} onChange={() => toggleSubject(s.id)} />
                <span>{lang === "ar" ? s.nameAr : s.nameFr}</span>
              </label>
            ))}
          </div>
          <div className="divider" />
          <label className="label">{t("institution")}</label>
          <select className="input text-sm" value={institution} onChange={e => setInstitution(e.target.value)}>
            <option value="">{t("allInstitutions")}</option>
            {INSTITUTIONS.map(i => <option key={i} value={i}>{i}</option>)}
          </select>
          {(selected.length > 0 || institution || q) && (
            <button className="btn btn-ghost text-sm mt-3 w-full" onClick={() => { setSelected([]); setInstitution(""); setQ(""); }}>
              {t("allSubjects")}
            </button>
          )}
        </aside>

        <section className="lg:col-span-3 space-y-4 reveal reveal-delay-1">
          <div className="card p-5 passit-dash-card">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="passit-eyebrow"><span className="passit-eyebrow-dot" /> Pass It</span>
                <h2 className="font-bold text-[#1f3e34] text-lg mt-2">Pass It — Student Marketplace</h2>
                <p className="text-sm text-[#6a7d76] mt-1">Buy, sell, and request study materials with other students.</p>
              </div>
              <button
                type="button"
                className="btn btn-primary !py-2.5 !px-4 text-sm"
                onClick={openPassIt}
              >
                Open Pass It
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
              <Link href="/pass-it?tab=sell" className="passit-dash-stat">
                <span className="passit-dash-stat-value">{passit.myOffers}</span>
                <span className="passit-dash-stat-label">My Offers</span>
              </Link>
              <Link href="/pass-it?tab=requests" className="passit-dash-stat">
                <span className="passit-dash-stat-value">{passit.myRequests}</span>
                <span className="passit-dash-stat-label">My Requests</span>
              </Link>
              <Link href="/pass-it?tab=messages" className="passit-dash-stat">
                <span className="passit-dash-stat-value">{passit.unread}</span>
                <span className="passit-dash-stat-label">Unread Messages</span>
              </Link>
              <Link href="/pass-it?tab=buy" className="passit-dash-stat">
                <span className="passit-dash-stat-value">{passit.saved}</span>
                <span className="passit-dash-stat-label">Saved Offers</span>
              </Link>
            </div>
            <div className="flex flex-wrap gap-2 mt-4">
              <Link href="/pass-it?tab=buy" className="btn btn-outline !py-2 !px-3 text-sm">Buy It</Link>
              <Link href="/pass-it?tab=publish-sell" className="btn btn-outline !py-2 !px-3 text-sm">Sell It</Link>
              <Link href="/pass-it?tab=requests" className="btn btn-ghost text-sm">Student Requests</Link>
            </div>
          </div>

          <StudentLiveLessonsPanel />

          <div className="card p-5 buildit-dash-card">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="buildit-dash-icon" aria-hidden="true">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M12 2 3 7l9 5 9-5-9-5Z" />
                    <path d="m3 17 9 5 9-5" />
                    <path d="m3 12 9 5 9-5" />
                  </svg>
                </div>
                <div>
                  <span className="passit-eyebrow"><span className="passit-eyebrow-dot" /> Build It</span>
                  <h2 className="font-bold text-[#1f3e34] text-lg mt-2">Build It — Creator Space</h2>
                  <p className="text-sm text-[#6a7d76] mt-1 max-w-2xl">Create and sell courses, share your skills, build learning communities, and earn money from your knowledge.</p>
                </div>
              </div>
              <Link href="/buildit" className="btn btn-primary !py-2.5 !px-4 text-sm">Explore Build It</Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
              <div className="passit-dash-stat">
                <span className="passit-dash-stat-value">Courses</span>
                <span className="passit-dash-stat-label">Learn practical skills</span>
              </div>
              <div className="passit-dash-stat">
                <span className="passit-dash-stat-value">Community</span>
                <span className="passit-dash-stat-label">Grow with creators</span>
              </div>
              <div className="passit-dash-stat">
                <span className="passit-dash-stat-value">Earnings</span>
                <span className="passit-dash-stat-label">Share what you know</span>
              </div>
            </div>
          </div>
          <div className="card p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 className="font-bold text-[#1f3e34] text-lg">{t("myBookings")}</h2>
              <span className="text-sm text-[#6a7d76]">{bookings.length}</span>
            </div>
            {bookingMsg && <div className="alert alert-success mb-3">{bookingMsg}</div>}
            {bookings.length === 0 ? (
              <p className="text-sm text-[#6a7d76]">{t("noResults")}</p>
            ) : (
              <div className="space-y-3">
                {bookings.map((b:any) => (
                  <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-[#e2ece7]">
                    <div>
                      <div className="font-semibold text-[#1f3e34]">{b.teacher?.firstName} {b.teacher?.lastName} — <span className="text-[#1f5f4a]">{lang==="ar"?b.subject?.nameAr:b.subject?.nameFr}</span></div>
                      <div className="text-xs text-[#6a7d76] mt-1">{t("paymentMethod")}: <b>{b.paymentMethod}</b> • {t("status")}: <b>{b.status}</b></div>
                      {b.note && <div className="text-xs text-[#6a7d76] mt-1">{b.note}</div>}
                    </div>
                    {b.status === "PENDING" && <button className="btn btn-danger !py-2 !px-3 text-sm" onClick={() => cancelBooking(b.id)}>{t("cancel")}</button>}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="card p-4 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div>
              <h2 className="font-bold text-[#1f3e34] text-lg">{t("findTeachers")}</h2>
              <p className="text-sm text-[#6a7d76]">{filtered.length} {t("teachers").toLowerCase()}</p>
            </div>
            <input className="input sm:max-w-xs" placeholder={t("search") + "..."} value={q} onChange={e => setQ(e.target.value)} />
          </div>

          {loading ? (
            <div className="card p-8 text-center text-[#6a7d76]">...</div>
          ) : filtered.length === 0 ? (
            <div className="card p-10 text-center">
              <div className="text-[#6a7d76]">{t("noResults")}</div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map(teacher => (
                <div key={teacher.id} className="card p-5 flex flex-col">
                  <div className="flex items-start gap-4">
                    <div className="h-14 w-14 rounded-2xl bg-[#e8f3ee] overflow-hidden flex items-center justify-center text-[#1f5f4a] font-bold shrink-0">
                      {teacher.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={teacher.photoUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span>{teacher.firstName?.[0]}{teacher.lastName?.[0]}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-[#1f3e34]">{teacher.firstName} {teacher.lastName}</div>
                      <div className="text-sm text-[#64766f]">{teacher.institution}</div>
                      <div className="text-xs text-[#7a8a85] mt-0.5">{t("year")}: {teacher.academicYear}</div>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {teacher.subjects.map(s => (
                      <span key={s.subject.id} className="badge">{lang === "ar" ? s.subject.nameAr : s.subject.nameFr}</span>
                    ))}
                  </div>
                  <p className="text-sm text-[#5f726c] mt-3 line-clamp-2 min-h-[40px]">
                    {teacher.advertisements[0]?.description || teacher.bio || "—"}
                  </p>
                  <div className="mt-4 pt-3 border-t border-[#e6eeeb] flex items-center justify-between gap-3">
                    <span className="text-xs text-[#7a8a85]">{teacher.advertisements.length} {t("ads").toLowerCase()}</span>
                    <Link href={`/teachers/${teacher.id}`} className="btn btn-primary !py-2 !px-4 text-sm">{t("viewProfile")}</Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
