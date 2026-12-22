"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { AuthAtmosphere } from "@/components/AuthAtmosphere";
import { AuthField } from "@/components/AuthField";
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
    <div className="auth-page page-bg min-h-screen">
      <AuthAtmosphere />
      <GlowCursor />
      <SiteHeader />
      <main className="container-shell auth-register-main">
        <div className="auth-card auth-card--form auth-panel-enter">
          <div className="auth-card-sheen" aria-hidden="true" />
          <Link href="/" className="auth-back">← {t("backHome")}</Link>
          <div className="auth-panel-head">
            <span className="auth-kicker"><span className="auth-kicker-dot" />{t("student")}</span>
            <h1 className="auth-title">{t("createStudentAccount")}</h1>
            <p className="auth-subtitle">{t("fillInfo")}</p>
          </div>

          {error && <div className="alert alert-error auth-alert">{error}</div>}

          <form onSubmit={onSubmit} className="auth-stagger">
            <div className="auth-two">
              <AuthField label={t("firstName")} icon="user">
                <input className="input auth-input" placeholder=" " value={form.firstName} onChange={(e) => set("firstName", e.target.value)} required />
              </AuthField>
              <AuthField label={t("lastName")} icon="user">
                <input className="input auth-input" placeholder=" " value={form.lastName} onChange={(e) => set("lastName", e.target.value)} required />
              </AuthField>
            </div>

            <div className="auth-two">
              <AuthField label={t("dob")} icon="calendar">
                <input className="input auth-input" type="date" value={form.dateOfBirth} onChange={(e) => set("dateOfBirth", e.target.value)} required />
              </AuthField>
              <div className="auth-upload">
                <label className="auth-upload-label">{t("photo")} <span>({t("optional")})</span></label>
                <label className="auth-upload-box">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <path d="M17 8l-5-5-5 5" />
                    <path d="M12 3v12" />
                  </svg>
                  <span>{photo ? photo.name : t("uploadPhoto")}</span>
                  <input className="hidden" type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] || null)} />
                </label>
              </div>
            </div>

            <AuthField label={t("institution")} icon="school" kind="select">
              <select className="input auth-input" value={form.institution} onChange={(e) => set("institution", e.target.value)} required>
                <option value="">{t("selectInstitution")}</option>
                {INSTITUTIONS.map((i) => <option key={i} value={i}>{i}</option>)}
              </select>
            </AuthField>

            <AuthField label={t("academicYear")} icon="year" kind="select">
              <select className="input auth-input" value={form.academicYear} onChange={(e) => set("academicYear", e.target.value)} required>
                <option value="">{t("selectYear")}</option>
                {ACADEMIC_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </AuthField>

            <div className="auth-two">
              <AuthField label={t("email")} icon="mail">
                <input className="input auth-input" type="email" dir="ltr" placeholder=" " value={form.email} onChange={(e) => set("email", e.target.value)} required />
              </AuthField>
              <AuthField label={t("password")} icon="lock" hint={<span className="auth-hint">{t("passwordRules")}</span>}>
                <input className="input auth-input" type="password" dir="ltr" minLength={6} placeholder=" " value={form.password} onChange={(e) => set("password", e.target.value)} required />
              </AuthField>
            </div>

            <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
              <span>{loading ? t("creating") : t("submit")}</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
