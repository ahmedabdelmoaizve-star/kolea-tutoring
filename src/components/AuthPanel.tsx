"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n";

export function AuthPanel() {
  const { t } = useI18n();
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "PENDING") setError(t("pendingLogin"));
        else if (data.error === "REJECTED") setError(t("rejectedMsg"));
        else if (data.error === "SUSPENDED") setError(t("suspendedMsg"));
        else setError(t("loginError"));
        return;
      }
      router.push(data.redirect || "/dashboard/student");
      router.refresh();
    } catch {
      setError(t("genericError"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div id="auth" className="card p-6 sm:p-8 fade-in">
      <div className="flex gap-2 mb-6 bg-[#f2f7f5] p-1 rounded-xl">
        <button
          onClick={() => setMode("login")}
          className={`flex-1 py-2.5 rounded-lg font-semibold text-sm ${mode === "login" ? "bg-white text-[#1f5f4a] shadow-sm" : "text-[#60736d]"}`}
        >
          {t("login")}
        </button>
        <button
          onClick={() => setMode("register")}
          className={`flex-1 py-2.5 rounded-lg font-semibold text-sm ${mode === "register" ? "bg-white text-[#1f5f4a] shadow-sm" : "text-[#60736d]"}`}
        >
          {t("register")}
        </button>
      </div>

      {mode === "login" ? (
        <form onSubmit={onLogin} className="space-y-4">
          <div>
            <h2 className="text-2xl font-extrabold text-[#183c30]">{t("welcomeBack")}</h2>
            <p className="text-sm text-[#64766f] mt-1">{t("loginSubtitle")}</p>
          </div>
          {error && <div className="alert alert-error">{error}</div>}
          <div>
            <label className="label">{t("email")}</label>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className="label">{t("password")}</label>
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <div className="flex items-center justify-between gap-3 text-sm">
            <label className="flex items-center gap-2 text-[#556763]">
              <input type="checkbox" className="accent-[#1f5f4a]" />
              <span>{t("remember")}</span>
            </label>
            <span className="text-[#6a7d76]">{t("forgot")}</span>
          </div>
          <button type="submit" className="btn btn-primary w-full" disabled={loading}>
            {loading ? t("loggingIn") : t("loginBtn")}
          </button>
          <p className="text-sm text-center text-[#64766f]">
            {t("noAccount")}{" "}
            <button type="button" onClick={() => setMode("register")} className="text-[#1f5f4a] font-semibold hover:underline">
              {t("createAccount")}
            </button>
          </p>
        </form>
      ) : (
        <div className="space-y-5">
          <div>
            <h2 className="text-2xl font-extrabold text-[#183c30]">{t("createAccount")}</h2>
            <p className="text-sm text-[#64766f] mt-1">{t("fillInfo")}</p>
          </div>
          <p className="text-sm font-semibold text-[#355149]">{t("iAm")} :</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <a href="/register/teacher" className="card p-5 hover:border-[#8fb9a7] hover:shadow-md transition block">
              <div className="h-11 w-11 rounded-xl bg-[#e8f3ee] text-[#1f5f4a] flex items-center justify-center mb-3">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Z"/><path d="M4 20a8 8 0 0 1 16 0"/><path d="M17 8h4m-2-2v4"/></svg>
              </div>
              <div className="font-bold text-[#1f3e34]">{t("teacher")}</div>
              <p className="text-sm text-[#64766f] mt-1">{t("teacherDesc")}</p>
            </a>
            <a href="/register/student" className="card p-5 hover:border-[#8fb9a7] hover:shadow-md transition block">
              <div className="h-11 w-11 rounded-xl bg-[#e8f3ee] text-[#1f5f4a] flex items-center justify-center mb-3">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 7l9-4 9 4-9 4-9-4Z"/><path d="M7 10v5c0 1.7 2.2 3 5 3s5-1.3 5-3v-5"/></svg>
              </div>
              <div className="font-bold text-[#1f3e34]">{t("student")}</div>
              <p className="text-sm text-[#64766f] mt-1">{t("studentDesc")}</p>
            </a>
          </div>
          <p className="text-sm text-center text-[#64766f]">
            {t("haveAccount")}{" "}
            <button type="button" onClick={() => setMode("login")} className="text-[#1f5f4a] font-semibold hover:underline">
              {t("login")}
            </button>
          </p>
        </div>
      )}
    </div>
  );
}
