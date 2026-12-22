"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/DashboardShell";
import { useI18n } from "@/lib/i18n";
import { INSTITUTIONS } from "@/lib/constants";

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
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [institution, setInstitution] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [bookings, setBookings] = useState<any[]>([]);
  const [bookingMsg, setBookingMsg] = useState<string | null>(null);

  async function loadBookings() {
    const r = await fetch("/api/bookings").then(r=>r.json()).catch(()=>({bookings:[]}));
    setBookings(r.bookings || []);
  }

  useEffect(() => {
    fetch("/api/auth/me").then(r => r.json()).then(d => {
      const p = d.user?.studentProfile;
      if (p) { setName(p.firstName); setPhotoUrl(p.photoUrl || null); }
    }).catch(() => {});
    fetch("/api/subjects").then(r => r.json()).then(d => setSubjects(d.subjects || []));
    loadBookings();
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

  return (
    <DashboardShell role="STUDENT" title={`${t("hello")}${name ? `, ${name}` : ""}`} subtitle={t("studentDashboardDesc")}>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <aside className="card p-5 lg:col-span-1 h-fit reveal">
          <div className="flex items-center gap-3 mb-4 pb-4 border-b border-[#e2ece7]">
            <div className="h-12 w-12 rounded-full overflow-hidden bg-[#e8f3ee] border border-[#d7e5df] flex items-center justify-center shrink-0">
              {photoUrl ? (
                <img src={photoUrl} alt={name || t("student")} className="h-full w-full object-cover" />
              ) : (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1f5f4a" strokeWidth="1.6">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 20a8 8 0 0 1 16 0" />
                </svg>
              )}
            </div>
            <div className="min-w-0">
              <div className="font-bold text-[#1f3e34] truncate">{name || t("student")}</div>
              <div className="text-xs text-[#6a7d76]">{t("student")}</div>
            </div>
          </div>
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
