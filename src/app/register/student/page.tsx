"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { GlowCursor } from "@/components/GlowCursor";
import { useI18n } from "@/lib/i18n";
import { INSTITUTIONS, ACADEMIC_YEARS } from "@/lib/constants";

export default function StudentRegisterPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    institution: "",
    academicYear: "",
    email: "",
    password: "",
  });
  const [photo, setPhoto] = useState<File | null>(null);

  function set<K extends keyof typeof form>(k: K, v: string) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("role", "STUDENT");
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (photo) fd.append("photo", photo);
      const res = await fetch("/api/auth/register", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        const map: Record<string, string> = {
          EMAIL_EXISTS: t("alreadyUsed"),
          INVALID_FILE_TYPE: t("invalidFile"),
          FILE_TOO_LARGE: t("invalidFile"),
          MISSING_FIELDS: t("required"),
        };
        setError(map[data.error] || t("genericError"));
        return;
      }
      router.push("/dashboard/student");
      router.refresh();
    } catch {
      setError(t("genericError"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-bg min-h-screen">
      <GlowCursor />
      <SiteHeader />
      <main className="container-shell py-10">
        <div className="max-w-2xl mx-auto">
          <Link href="/" className="text-sm font-semibold text-[#1f5f4a] hover:underline">← {t("backHome")}</Link>
          <div className="card p-6 sm:p-8 mt-4">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-12 w-12 rounded-xl bg-[#e8f3ee] text-[#1f5f4a] flex items-center justify-center">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 7l9-4 9 4-9 4-9-4Z"/><path d="M7 10v5c0 1.7 2.2 3 5 3s5-1.3 5-3v-5"/></svg>
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-[#183c30]">{t("createStudentAccount")}</h1>
                <p className="text-sm text-[#657772]">{t("fillInfo")}</p>
              </div>
            </div>

            {error && <div className="alert alert-error mb-4">{error}</div>}

            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">{t("firstName")}</label>
                  <input className="input" value={form.firstName} onChange={(e) => set("firstName", e.target.value)} required />
                </div>
                <div>
                  <label className="label">{t("lastName")}</label>
                  <input className="input" value={form.lastName} onChange={(e) => set("lastName", e.target.value)} required />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">{t("dob")}</label>
                  <input className="input" type="date" value={form.dateOfBirth} onChange={(e) => set("dateOfBirth", e.target.value)} required />
                </div>
                <div>
                  <label className="label">{t("photo")} <span className="text-[#7a8a85] font-normal">({t("optional")})</span></label>
                  <input className="input" type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] || null)} />
                </div>
              </div>
              <div>
                <label className="label">{t("institution")}</label>
                <select className="input" value={form.institution} onChange={(e) => set("institution", e.target.value)} required>
                  <option value="">{t("selectInstitution")}</option>
                  {INSTITUTIONS.map((i) => <option key={i} value={i}>{i}</option>)}
                </select>
              </div>
              <div>
                <label className="label">{t("academicYear")}</label>
                <select className="input" value={form.academicYear} onChange={(e) => set("academicYear", e.target.value)} required>
                  <option value="">{t("selectYear")}</option>
                  {ACADEMIC_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">{t("email")}</label>
                  <input className="input" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required />
                </div>
                <div>
                  <label className="label">{t("password")}</label>
                  <input className="input" type="password" minLength={6} value={form.password} onChange={(e) => set("password", e.target.value)} required />
                  <p className="text-xs text-[#6b7d77] mt-1">{t("passwordRules")}</p>
                </div>
              </div>
              <button type="submit" className="btn btn-primary w-full" disabled={loading}>
                {loading ? t("creating") : t("submit")}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
