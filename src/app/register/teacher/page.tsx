"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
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
    <div className="page-bg min-h-screen">
      <GlowCursor />
      <SiteHeader />
      <main className="container-shell py-10">
        <div className="max-w-3xl mx-auto">
          <Link href="/" className="text-sm font-semibold text-[#1f5f4a] hover:underline">← {t("backHome")}</Link>
          <div className="card p-6 sm:p-8 mt-4">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-12 w-12 rounded-xl bg-[#e8f3ee] text-[#1f5f4a] flex items-center justify-center">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Z"/><path d="M4 20a8 8 0 0 1 16 0"/><path d="M17 8h4m-2-2v4"/></svg>
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-[#183c30]">{t("createTeacherAccount")}</h1>
                <p className="text-sm text-[#657772]">{t("fillInfo")}</p>
              </div>
            </div>

            {error && <div className="alert alert-error mb-4">{error}</div>}
            {success && (
              <div className="alert alert-success mb-4">
                {success}{" "}
                <Link href="/" className="underline font-semibold">{t("login")}</Link>
              </div>
            )}

            <form onSubmit={onSubmit} className="space-y-5">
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

              <div>
                <label className="label">{t("subjectsTeach")}</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                  {subjects.map((s) => (
                    <label key={s.id} className="chip">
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

              <div>
                <label className="label">{t("transcript")}</label>
                <p className="text-xs text-[#6a7d77] mb-2">{t("transcriptHint")}</p>
                <input
                  className="input"
                  type="file"
                  accept=".pdf,image/*"
                  onChange={(e) => onTranscriptChange(e.target.files?.[0] || null)}
                  required
                />
                {transcript && (
                  <div className="mt-3 p-3 rounded-xl bg-[#f7faf9] border border-[#dbe7e2]">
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
