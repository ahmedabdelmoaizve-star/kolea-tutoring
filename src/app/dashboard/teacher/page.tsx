"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { useI18n } from "@/lib/i18n";
import { INSTITUTIONS, ACADEMIC_YEARS } from "@/lib/constants";
import { TeacherLessonsPanel } from "@/components/dashboard/TeacherLessonsPanel";
import { TeacherLiveLessonsPanel } from "@/components/dashboard/TeacherLiveLessonsPanel";
import { TeacherPostsPanel } from "@/components/dashboard/TeacherPostsPanel";

type Profile = {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  institution: string;
  academicYear: string;
  photoUrl?: string | null;
  bio?: string | null;
  experience?: string | null;
  subjects: { subject: { id: string; nameFr: string; nameAr: string } }[];
  socialAccounts: { platform: string; url: string }[];
  transcripts: { subject: { nameFr: string }; fileUrl: string; status: string }[];
  user: { status: string; email: string; role?: string };
};

type Ad = {
  id: string;
  subjectId: string;
  subject: { nameFr: string; nameAr: string };
  title: string | null;
  description: string;
  experience: string | null;
  method: string | null;
  availability: string | null;
  contactInfo: string | null;
  isActive: boolean;
};

const PLATFORMS = ["facebook", "instagram", "whatsapp", "telegram", "linkedin"];

export default function TeacherDashboard() {
  const { t, lang } = useI18n();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ads, setAds] = useState<Ad[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [me, setMe] = useState<any>(null);
  const [tab, setTab] = useState<"profile" | "ads" | "publish" | "bookings" | "lessons" | "live" | "posts">("profile");
  const [profileForm, setProfileForm] = useState<any>({ socials: [] });
  const [adForm, setAdForm] = useState<any>({ isActive: true });
  const [editingAd, setEditingAd] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    const [meRes, pRes, aRes, bRes] = await Promise.all([
      fetch("/api/auth/me").then(r => r.json()),
      fetch("/api/teacher/profile").then(r => r.json()),
      fetch("/api/teacher/ads").then(r => r.json()),
      fetch("/api/bookings").then(r => r.json()).catch(() => ({ bookings: [] })),
    ]);
    setMe(meRes.user);
    setProfile(pRes.profile);
    setAds(aRes.ads || []);
    setBookings(bRes.bookings || []);
    if (pRes.profile) {
      setProfileForm({
        firstName: pRes.profile.firstName,
        lastName: pRes.profile.lastName,
        institution: pRes.profile.institution,
        academicYear: pRes.profile.academicYear,
        bio: pRes.profile.bio || "",
        experience: pRes.profile.experience || "",
        ccp: pRes.profile.ccp || "",
        baridimob: pRes.profile.baridimob || "",
        socials: pRes.profile.socialAccounts?.length ? pRes.profile.socialAccounts : [{ platform: "whatsapp", url: "" }],
      });
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const fd = new FormData();
      ["firstName", "lastName", "institution", "academicYear", "bio", "experience", "ccp", "baridimob"].forEach(k => fd.append(k, profileForm[k] || ""));
      fd.append("socials", JSON.stringify((profileForm.socials || []).filter((s: any) => s.url?.trim())));
      if (profileForm.photo) fd.append("photo", profileForm.photo);
      const res = await fetch("/api/teacher/profile", { method: "PUT", body: fd });
      if (!res.ok) throw new Error();
      setMsg({ type: "success", text: t("successProfile") });
      await load();
    } catch {
      setMsg({ type: "error", text: t("genericError") });
    } finally {
      setBusy(false);
    }
  }

  async function submitAd(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const payload = {
        subjectId: adForm.subjectId,
        title: adForm.title,
        description: adForm.description,
        experience: adForm.experience,
        method: adForm.method,
        availability: adForm.availability,
        contactInfo: adForm.contactInfo,
        isActive: true,
      };
      const res = await fetch(editingAd ? `/api/teacher/ads/${editingAd}` : "/api/teacher/ads", {
        method: editingAd ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const d = await res.json();
        if (d.error === "NOT_APPROVED") setMsg({ type: "error", text: t("pendingMsg") });
        else setMsg({ type: "error", text: t("genericError") });
        return;
      }
      setMsg({ type: "success", text: t("successAd") });
      setAdForm({ isActive: true });
      setEditingAd(null);
      setTab("ads");
      await load();
    } catch {
      setMsg({ type: "error", text: t("genericError") });
    } finally {
      setBusy(false);
    }
  }

  function editAd(ad: Ad) {
    setEditingAd(ad.id);
    setAdForm(ad);
    setTab("publish");
  }

  async function toggleAd(ad: Ad) {
    const res = await fetch(`/api/teacher/ads/${ad.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...ad, isActive: !ad.isActive }),
    });
    if (res.ok) await load();
  }

  async function deleteAd(ad: Ad) {
    if (!confirm(t("confirmDelete"))) return;
    const res = await fetch(`/api/teacher/ads/${ad.id}`, { method: "DELETE" });
    if (res.ok) await load();
  }

  const status = me?.status || profile?.user.status;

  if (loading || !profile) {
    return <DashboardShell role="TEACHER" title={t("dashboard")}><div className="card p-8 text-center text-[#6a7d76]">...</div></DashboardShell>;
  }

  if (status !== "APPROVED") {
    return (
      <DashboardShell role="TEACHER" title={`${t("hello")}, ${profile.firstName}`} subtitle={t("teacherDashboardDesc")}>
        <div className={`alert ${status === "PENDING" ? "alert-info" : "alert-error"} max-w-3xl`}>
          {status === "PENDING" ? t("pendingMsg") : status === "REJECTED" ? t("rejectedMsg") : t("suspendedMsg")}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 max-w-3xl">
          <div className="card p-5"><div className="text-sm text-[#64766f]">{t("status")}</div><div className="font-bold mt-1">{status}</div></div>
          <div className="card p-5"><div className="text-sm text-[#64766f]">{t("subjects")}</div><div className="font-bold mt-1">{profile.subjects.length}</div></div>
          <div className="card p-5"><div className="text-sm text-[#64766f]">{t("document")}</div><div className="font-bold mt-1">{profile.transcripts.length}</div></div>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell role="TEACHER" title={`${t("hello")}, ${profile.firstName}`} subtitle={t("teacherDashboardDesc")}>
      {msg && <div className={`alert ${msg.type === "success" ? "alert-success" : "alert-error"} mb-5`}>{msg.text}</div>}

      <div className="flex flex-wrap gap-2 mb-6">
        <button className={`btn ${tab === "profile" ? "btn-primary" : "btn-outline"}`} onClick={() => setTab("profile")}>{t("profile")}</button>
        <button className={`btn ${tab === "publish" ? "btn-primary" : "btn-outline"}`} onClick={() => { setEditingAd(null); setAdForm({ isActive: true }); setTab("publish"); }}>{t("publishAd")}</button>
        <button className={`btn ${tab === "ads" ? "btn-primary" : "btn-outline"}`} onClick={() => setTab("ads")}>{t("myAds")} ({ads.length})</button>
        <button className={`btn ${tab === "bookings" ? "btn-primary" : "btn-outline"}`} onClick={() => setTab("bookings")}>{t("myBookings")} ({bookings.length})</button>
        <button className={`btn ${tab === "lessons" ? "btn-primary" : "btn-outline"}`} onClick={() => setTab("lessons")}>{t("myLessons")}</button>
        <button className={`btn ${tab === "live" ? "btn-primary" : "btn-outline"}`} onClick={() => setTab("live")}>My Live Lessons</button>
        <button className={`btn ${tab === "posts" ? "btn-primary" : "btn-outline"}`} onClick={() => setTab("posts")}>My Posts</button>
      </div>

      {tab === "profile" && (
        <form onSubmit={saveProfile} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="card p-6 lg:col-span-2 space-y-4">
            <h2 className="font-bold text-[#1f3e34] text-lg">{t("profile")}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><label className="label">{t("firstName")}</label><input className="input" value={profileForm.firstName || ""} onChange={e => setProfileForm({ ...profileForm, firstName: e.target.value })} required /></div>
              <div><label className="label">{t("lastName")}</label><input className="input" value={profileForm.lastName || ""} onChange={e => setProfileForm({ ...profileForm, lastName: e.target.value })} required /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">{t("institution")}</label>
                <select className="input" value={profileForm.institution || ""} onChange={e => setProfileForm({ ...profileForm, institution: e.target.value })}>
                  {INSTITUTIONS.map(i => <option key={i}>{i}</option>)}
                </select>
              </div>
              <div>
                <label className="label">{t("academicYear")}</label>
                <select className="input" value={profileForm.academicYear || ""} onChange={e => setProfileForm({ ...profileForm, academicYear: e.target.value })}>
                  {ACADEMIC_YEARS.map(y => <option key={y}>{y}</option>)}
                </select>
              </div>
            </div>
            <div><label className="label">{t("description")}</label><textarea className="input min-h-24" value={profileForm.bio || ""} onChange={e => setProfileForm({ ...profileForm, bio: e.target.value })} /></div>
            <div><label className="label">{t("experience")}</label><textarea className="input min-h-24" value={profileForm.experience || ""} onChange={e => setProfileForm({ ...profileForm, experience: e.target.value })} /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><label className="label">{t("ccp")}</label><input className="input" dir="ltr" placeholder="CCP / Clé" value={profileForm.ccp || ""} onChange={e => setProfileForm({ ...profileForm, ccp: e.target.value })} /></div>
              <div><label className="label">{t("baridimob")}</label><input className="input" dir="ltr" placeholder="00799999..." value={profileForm.baridimob || ""} onChange={e => setProfileForm({ ...profileForm, baridimob: e.target.value })} /></div>
            </div>
            <div>
              <label className="label">{t("photo")}</label>
              <input className="input" type="file" accept="image/*" onChange={e => setProfileForm({ ...profileForm, photo: e.target.files?.[0] })} />
            </div>
            <div className="divider" />
            <h3 className="font-bold text-[#1f3e34]">{t("social")}</h3>
            <p className="text-xs text-[#6a7d76]">{t("socialHint")}</p>
            {(profileForm.socials || []).map((s: any, i: number) => (
              <div key={i} className="grid grid-cols-2 gap-2">
                <select className="input" value={s.platform} onChange={e => {
                  const arr = [...profileForm.socials]; arr[i] = { ...s, platform: e.target.value }; setProfileForm({ ...profileForm, socials: arr });
                }}>
                  {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
                <div className="flex gap-2">
                  <input className="input" placeholder="https://..." value={s.url} onChange={e => {
                    const arr = [...profileForm.socials]; arr[i] = { ...s, url: e.target.value }; setProfileForm({ ...profileForm, socials: arr });
                  }} />
                  <button type="button" className="btn btn-danger !px-3" onClick={() => setProfileForm({ ...profileForm, socials: profileForm.socials.filter((_: any, idx: number) => idx !== i) })}>×</button>
                </div>
              </div>
            ))}
            <button type="button" className="btn btn-outline text-sm" onClick={() => setProfileForm({ ...profileForm, socials: [...(profileForm.socials || []), { platform: "whatsapp", url: "" }] })}>+ {t("add")}</button>
            <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={busy}>{busy ? t("saving") : t("save")}</button>
          </div>

          <aside className="space-y-4">
            <div className="card p-5">
              {profile.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.photoUrl} alt="" className="w-24 h-24 rounded-2xl object-cover mx-auto" />
              ) : (
                <div className="w-24 h-24 rounded-2xl bg-[#e8f3ee] text-[#1f5f4a] flex items-center justify-center text-3xl font-bold mx-auto">
                  {profile.firstName[0]}{profile.lastName[0]}
                </div>
              )}
              <div className="text-center mt-3 font-bold">{profile.firstName} {profile.lastName}</div>
              <div className="text-center text-sm text-[#64766f]">{me?.email || profile.user.email}</div>
              <div className="divider" />
              <div className="flex flex-wrap gap-2 justify-center">
                {profile.subjects.map(s => <span key={s.subject.id} className="badge">{lang === "ar" ? s.subject.nameAr : s.subject.nameFr}</span>)}
              </div>
            </div>
            <div className="card p-5">
              <h3 className="font-bold mb-2">{t("document")}</h3>
              {profile.transcripts.map((tr, i) => (
                <a key={i} href={tr.fileUrl} target="_blank" className="text-sm text-[#1f5f4a] underline block truncate">{tr.subject.nameFr} — {t("viewDoc")}</a>
              ))}
            </div>
          </aside>
        </form>
      )}

      {tab === "publish" && (
        <form onSubmit={submitAd} className="card p-6 max-w-3xl space-y-4">
          <h2 className="font-bold text-[#1f3e34] text-lg">{editingAd ? t("edit") : t("publishAd")}</h2>
          <div><label className="label">{t("subject")}</label>
            <select className="input" value={adForm.subjectId || ""} onChange={e => setAdForm({ ...adForm, subjectId: e.target.value })} required>
              <option value="">{t("selectSubject")}</option>
              {profile.subjects.map(s => <option key={s.subject.id} value={s.subject.id}>{lang === "ar" ? s.subject.nameAr : s.subject.nameFr}</option>)}
            </select>
          </div>
          <div><label className="label">{t("adTitle")}</label><input className="input" value={adForm.title || ""} onChange={e => setAdForm({ ...adForm, title: e.target.value })} /></div>
          <div><label className="label">{t("description")}</label><textarea className="input min-h-28" value={adForm.description || ""} onChange={e => setAdForm({ ...adForm, description: e.target.value })} required /></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className="label">{t("experience")}</label><textarea className="input min-h-20" value={adForm.experience || ""} onChange={e => setAdForm({ ...adForm, experience: e.target.value })} /></div>
            <div><label className="label">{t("method")}</label><textarea className="input min-h-20" value={adForm.method || ""} onChange={e => setAdForm({ ...adForm, method: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className="label">{t("availability")}</label><input className="input" value={adForm.availability || ""} onChange={e => setAdForm({ ...adForm, availability: e.target.value })} /></div>
            <div><label className="label">{t("contactInfo")}</label><input className="input" value={adForm.contactInfo || ""} onChange={e => setAdForm({ ...adForm, contactInfo: e.target.value })} /></div>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? t("publishing") : editingAd ? t("save") : t("publishAd")}</button>
            {editingAd && <button type="button" className="btn btn-outline" onClick={() => { setEditingAd(null); setAdForm({ isActive: true }); }}>{t("back")}</button>}
          </div>
        </form>
      )}

      {tab === "lessons" && <TeacherLessonsPanel />}
      {tab === "bookings" && (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>{t("student")}</th><th>{t("subject")}</th><th>{t("paymentMethod")}</th><th>{t("status")}</th><th>{t("actions")}</th></tr></thead>
            <tbody>
              {bookings.map((b:any) => (
                <tr key={b.id}>
                  <td className="font-semibold">{b.student?.firstName} {b.student?.lastName}</td>
                  <td>{lang==="ar"?b.subject?.nameAr:b.subject?.nameFr}</td>
                  <td>{b.paymentMethod}</td>
                  <td><span className={`badge ${b.status==="CONFIRMED"?"badge-approved":b.status==="CANCELLED"?"badge-rejected":"badge-pending"}`}>{b.status}</span></td>
                  <td className="flex gap-2">
                    {b.status==="PENDING" && <button className="btn btn-primary !py-1.5 !px-3 text-xs" onClick={async()=>{await fetch(`/api/bookings/${b.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:"CONFIRMED"})}); load();}}>{t("confirm")}</button>}
                    {b.status!=="CANCELLED" && <button className="btn btn-danger !py-1.5 !px-3 text-xs" onClick={async()=>{await fetch(`/api/bookings/${b.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:"CANCELLED"})}); load();}}>{t("cancel")}</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {bookings.length===0 && <p className="p-6 text-center text-sm text-[#6a7d76]">—</p>}
        </div>
      )}

      {tab === "ads" && (
        <div className="space-y-4">
          {ads.length === 0 ? (
            <div className="card p-10 text-center"><p className="text-[#6a7d76]">{t("noAdsYet")}</p><p className="text-sm text-[#7a8a85] mt-1">{t("publishFirst")}</p></div>
          ) : ads.map(ad => (
            <div key={ad.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="badge">{lang === "ar" ? ad.subject.nameAr : ad.subject.nameFr}</span>
                    <span className={`badge ${ad.isActive ? "badge-approved" : "badge-suspended"}`}>{ad.isActive ? t("active") : t("inactive")}</span>
                  </div>
                  {ad.title && <h3 className="font-bold text-[#1f3e34] mt-2">{ad.title}</h3>}
                  <p className="text-sm text-[#5f726c] mt-1 max-w-2xl">{ad.description}</p>
                  <div className="text-xs text-[#7a8a85] mt-2 flex flex-wrap gap-4">
                    {ad.method && <span><b>{t("method")}:</b> {ad.method}</span>}
                    {ad.availability && <span><b>{t("availability")}:</b> {ad.availability}</span>}
                    {ad.contactInfo && <span><b>{t("contactInfo")}:</b> {ad.contactInfo}</span>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button className="btn btn-outline !py-2 !px-3 text-sm" onClick={() => editAd(ad)}>{t("edit")}</button>
                  <button className="btn btn-outline !py-2 !px-3 text-sm" onClick={() => toggleAd(ad)}>{ad.isActive ? t("deactivate") : t("activate")}</button>
                  <button className="btn btn-danger !py-2 !px-3 text-sm" onClick={() => deleteAd(ad)}>{t("delete")}</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
