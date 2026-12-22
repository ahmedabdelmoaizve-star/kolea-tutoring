"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { useI18n } from "@/lib/i18n";
import { AdminRevenuePanel } from "@/components/dashboard/AdminRevenuePanel";

type PendingTeacher = {
  id: string;
  email: string;
  createdAt: string;
  status: string;
  teacherProfile: {
    firstName: string;
    lastName: string;
    institution: string;
    academicYear: string;
    photoUrl: string | null;
    subjects: { subject: { nameFr: string; nameAr: string } }[];
    transcripts: { fileUrl: string; fileName: string; status: string; subject: { nameFr: string } }[];
  };
};

export default function AdminDashboard() {
  const { t, lang } = useI18n();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<"overview" | "requests" | "users" | "ads" | "revenue">("overview");
  const [preview, setPreview] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/stats");
    if (res.ok) setData(await res.json());
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function act(id: string, action: string) {
    const res = await fetch(`/api/admin/teachers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (res.ok) await load();
  }

  async function toggleAd(id: string, isActive: boolean) {
    const res = await fetch(`/api/admin/ads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive }),
    });
    if (res.ok) await load();
  }

  if (loading || !data) {
    return <DashboardShell role="ADMIN" title={t("admin")}><div className="card p-8 text-center text-[#6a7d76]">...</div></DashboardShell>;
  }

  const stats = [
    { label: t("totalStudents"), value: data.stats.totalStudents },
    { label: t("totalTeachers"), value: data.stats.totalTeachers },
    { label: t("pendingTeachers"), value: data.stats.pendingTeachers },
    { label: t("approvedTeachers"), value: data.stats.approvedTeachers },
    { label: t("totalAds"), value: data.stats.totalAds },
  ];

  return (
    <DashboardShell role="ADMIN" title={t("admin")} subtitle={t("adminDashboardDesc")}>
      <div className="flex flex-wrap gap-2 mb-6">
        <button className={`btn ${tab === "overview" ? "btn-primary" : "btn-outline"}`} onClick={() => setTab("overview")}>{t("dashboard")}</button>
        <button className={`btn ${tab === "requests" ? "btn-primary" : "btn-outline"}`} onClick={() => setTab("requests")}>{t("pendingRequests")} ({data.stats.pendingTeachers})</button>
        <button className={`btn ${tab === "users" ? "btn-primary" : "btn-outline"}`} onClick={() => setTab("users")}>{t("users")}</button>
        <button className={`btn ${tab === "ads" ? "btn-primary" : "btn-outline"}`} onClick={() => setTab("ads")}>{t("ads")}</button>
        <button className={`btn ${tab === "revenue" ? "btn-primary" : "btn-outline"}`} onClick={() => setTab("revenue")}>{t("revenueManagement")}</button>
      </div>

      {tab === "revenue" && <AdminRevenuePanel />}
      {tab === "overview" && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {stats.map(s => (
              <div key={s.label} className="card stat-card">
                <div className="stat-value">{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
          </div>
          <div className="card p-6 mt-6">
            <h2 className="font-bold text-lg text-[#1f3e34] mb-4">{t("pendingRequests")}</h2>
            {data.pendingList.length === 0 ? (
              <p className="text-sm text-[#6a7d76]">—</p>
            ) : (
              <div className="space-y-3">
                {data.pendingList.map((u: PendingTeacher) => (
                  <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-[#e2ece7]">
                    <div>
                      <div className="font-semibold">{u.teacherProfile.firstName} {u.teacherProfile.lastName}</div>
                      <div className="text-xs text-[#6a7d76]">{u.email} • {u.teacherProfile.institution}</div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {u.teacherProfile.subjects.map(s => <span key={s.subject.nameFr} className="badge">{lang === "ar" ? s.subject.nameAr : s.subject.nameFr}</span>)}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button className="btn btn-primary !py-2 !px-4 text-sm" onClick={() => act(u.id, "approve")}>{t("approve")}</button>
                      <button className="btn btn-danger !py-2 !px-4 text-sm" onClick={() => act(u.id, "reject")}>{t("reject")}</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {tab === "requests" && (
        <div className="space-y-4">
          {data.pendingList.length === 0 ? (
            <div className="card p-10 text-center text-[#6a7d76]">—</div>
          ) : data.pendingList.map((u: PendingTeacher) => (
            <div key={u.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex gap-4">
                  <div className="h-14 w-14 rounded-2xl bg-[#e8f3ee] overflow-hidden flex items-center justify-center text-[#1f5f4a] font-bold shrink-0">
                    {u.teacherProfile.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={u.teacherProfile.photoUrl} alt="" className="h-full w-full object-cover" />
                    ) : <span>{u.teacherProfile.firstName[0]}{u.teacherProfile.lastName[0]}</span>}
                  </div>
                  <div>
                    <div className="font-bold text-[#1f3e34]">{u.teacherProfile.firstName} {u.teacherProfile.lastName}</div>
                    <div className="text-sm text-[#64766f]">{u.email}</div>
                    <div className="text-sm text-[#64766f]">{u.teacherProfile.institution} — {u.teacherProfile.academicYear}</div>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {u.teacherProfile.subjects.map(s => <span key={s.subject.nameFr} className="badge">{lang === "ar" ? s.subject.nameAr : s.subject.nameFr}</span>)}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button className="btn btn-primary !py-2 !px-4 text-sm" onClick={() => act(u.id, "approve")}>{t("approve")}</button>
                  <button className="btn btn-danger !py-2 !px-4 text-sm" onClick={() => act(u.id, "reject")}>{t("reject")}</button>
                </div>
              </div>
              <div className="divider" />
              <h4 className="font-semibold text-sm mb-2">{t("transcript")}</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {u.teacherProfile.transcripts.map((tr, i) => (
                  <div key={i} className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#e2ece7] text-sm">
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{tr.subject.nameFr}</div>
                      <div className="text-xs text-[#6a7d76] truncate">{tr.fileName}</div>
                    </div>
                    <button className="btn btn-outline !py-2 !px-3 text-xs" onClick={() => setPreview(tr.fileUrl)}>{t("viewDoc")}</button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "users" && (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>{t("name")}</th><th>{t("email")}</th><th>{t("role")}</th><th>{t("status")}</th><th>{t("actions")}</th></tr></thead>
            <tbody>
              {[...data.teachers.map((u: any) => ({ ...u, p: u.teacherProfile })), ...data.students.map((u: any) => ({ ...u, p: u.studentProfile }))].map((u: any) => (
                <tr key={u.id}>
                  <td className="font-semibold">{u.p?.firstName} {u.p?.lastName}</td>
                  <td dir="ltr" className="text-left">{u.email}</td>
                  <td>{t(u.role === "TEACHER" ? "teacher" : "student")}</td>
                  <td><span className={`badge badge-${u.status.toLowerCase()}`}>{t(u.status.toLowerCase())}</span></td>
                  <td>
                    {u.role === "TEACHER" && (
                      <div className="flex gap-2">
                        {u.status !== "APPROVED" && <button className="btn btn-primary !py-1.5 !px-3 text-xs" onClick={() => act(u.id, "approve")}>{t("approve")}</button>}
                        {u.status !== "SUSPENDED" && <button className="btn btn-danger !py-1.5 !px-3 text-xs" onClick={() => act(u.id, "suspend")}>{t("suspend")}</button>}
                        {u.status === "SUSPENDED" && <button className="btn btn-outline !py-1.5 !px-3 text-xs" onClick={() => act(u.id, "activate")}>{t("activate")}</button>}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "ads" && (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>{t("subject")}</th><th>{t("teacher")}</th><th>{t("description")}</th><th>{t("status")}</th><th>{t("actions")}</th></tr></thead>
            <tbody>
              {data.ads.map((ad: any) => (
                <tr key={ad.id}>
                  <td>{lang === "ar" ? ad.subject.nameAr : ad.subject.nameFr}</td>
                  <td>{ad.teacher.firstName} {ad.teacher.lastName}</td>
                  <td className="max-w-sm truncate">{ad.description}</td>
                  <td><span className={`badge ${ad.isActive ? "badge-approved" : "badge-suspended"}`}>{ad.isActive ? t("active") : t("inactive")}</span></td>
                  <td>
                    <button className="btn btn-outline !py-1.5 !px-3 text-xs" onClick={() => toggleAd(ad.id, !ad.isActive)}>
                      {ad.isActive ? t("deactivate") : t("activate")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.ads.length === 0 && <p className="p-6 text-center text-sm text-[#6a7d76]">—</p>}
        </div>
      )}

      {preview && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setPreview(null)}>
          <div className="bg-white rounded-xl max-w-4xl max-h-[90vh] overflow-auto" onClick={e => e.stopPropagation()}>
            <div className="p-3 flex justify-between items-center border-b">
              <span className="font-semibold">{t("document")}</span>
              <button className="btn btn-ghost" onClick={() => setPreview(null)}>×</button>
            </div>
            {preview.toLowerCase().endsWith(".pdf") ? (
              <iframe src={preview} className="w-full h-[75vh]" title="Transcript preview" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Transcript preview" className="max-w-full max-h-[75vh]" />
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
