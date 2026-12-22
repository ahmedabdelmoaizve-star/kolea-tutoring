"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { AuthAtmosphere } from "@/components/AuthAtmosphere";
import { AuthField } from "@/components/AuthField";
import { GlowCursor } from "@/components/GlowCursor";
import { useI18n } from "@/lib/i18n";
import { INSTITUTIONS, ACADEMIC_YEARS } from "@/lib/constants";

type Subject = { id: string; slug: string; nameFr: string; nameAr: string };

export default function TeacherRegisterPage() {
  const { t, lang } = useI18n();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [transcript, setTranscript] = useState<File | null>(null);
  const [transcriptPreview, setTranscriptPreview] = useState<string | null>(null);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    institution: "",
    academicYear: "",
    email: "",
    password: "",
  });

  useEffect(() => {
    fetch("/api/subjects")
      .then((r) => r.json())
      .then((d) => setSubjects(d.subjects || []))
      .catch(() => {});
  }, []);

  function set<K extends keyof typeof form>(k: K, v: string) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  function toggleSubject(id: string) {
    setSelectedSubjects((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function onTranscriptChange(file: File | null) {
    setTranscript(file);
    if (transcriptPreview) URL.revokeObjectURL(transcriptPreview);
    if (file && file.type.startsWith("image/")) {
      setTranscriptPreview(URL.createObjectURL(file));
    } else {
      setTranscriptPreview(null);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (selectedSubjects.length === 0) {
      setError(t("mustSelectSubject"));
      return;
    }
    if (!transcript) {
      setError(t("mustUploadTranscript"));
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("role", "TEACHER");
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      selectedSubjects.forEach((id) => fd.append("subjects", id));
      if (photo) fd.append("photo", photo);
      fd.append("transcript", transcript);
      const res = await fetch("/api/auth/register", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        const map: Record<string, string> = {
          EMAIL_EXISTS: t("alreadyUsed"),
          INVALID_FILE_TYPE: t("invalidFile"),
          FILE_TOO_LARGE: t("invalidFile"),
          MISSING_FIELDS: t("required"),
          NO_SUBJECTS: t("mustSelectSubject"),
          NO_TRANSCRIPT: t("mustUploadTranscript"),
        };
        setError(map[data.error] || t("genericError"));
        return;
      }
      setSuccess(t("accountCreatedPending"));
      setForm({ firstName: "", lastName: "", dateOfBirth: "", institution: "", academicYear: "", email: "", password: "" });
      setSelectedSubjects([]);
      setPhoto(null);
      setTranscript(null);
      setTranscriptPreview(null);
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
            <span className="auth-kicker"><span className="auth-kicker-dot" />{t("teacher")}</span>
            <h1 className="auth-title">{t("createTeacherAccount")}</h1>
            <p className="auth-subtitle">{t("fillInfo")}</p>
          </div>

          {error && <div className="alert alert-error auth-alert">{error}</div>}
          {success && (
            <div className="alert alert-success auth-alert">
              {success}{" "}
              <Link href="/" className="underline font-semibold">{t("login")}</Link>
            </div>
          )}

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

            <div className="auth-group">
              <label className="auth-group-label">{t("subjectsTeach")}</label>
              <div className="auth-chips">
                {subjects.map((s) => (
                  <label key={s.id} className={`auth-chip ${selectedSubjects.includes(s.id) ? "is-selected" : ""}`}>
                    <input
                      type="checkbox"
                      checked={selectedSubjects.includes(s.id)}
                      onChange={() => toggleSubject(s.id)}
                    />
                    <span>{lang === "ar" ? s.nameAr : s.nameFr}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="auth-group">
              <label className="auth-group-label">{t("transcript")}</label>
              <p className="auth-hint mb-2">{t("transcriptHint")}</p>
              <label className="auth-upload-box auth-upload-box--wide">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <path d="M17 8l-5-5-5 5" />
                  <path d="M12 3v12" />
                </svg>
                <span>{transcript ? transcript.name : t("uploadTranscript")}</span>
                <input
                  className="hidden"
                  type="file"
                  accept=".pdf,image/*"
                  onChange={(e) => onTranscriptChange(e.target.files?.[0] || null)}
                  required
                />
              </label>
              {transcript && (
                <div className="auth-doc-preview">
                  <div className="text-sm font-semibold text-[#28463d]">{t("document")}: {transcript.name}</div>
                  <div className="text-xs text-[#6b7d77] mt-1">{(transcript.size / 1024 / 1024).toFixed(2)} MB</div>
                  {transcriptPreview && (
                    <img src={transcriptPreview} alt="Transcript preview" className="mt-3 max-h-64 rounded-lg border border-[#dbe7e2] object-contain bg-white" />
                  )}
                  {transcript.type === "application/pdf" && (
                    <div className="mt-2 text-xs text-[#5f726c]">PDF — {t("viewDoc")} بعد التسجيل من لوحة الإدارة.</div>
                  )}
                </div>
              )}
            </div>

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
