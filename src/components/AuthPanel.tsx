"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import { AuthField } from "@/components/AuthField";

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  return value;
}

export function AuthPanel() {
  const { t } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get("next"));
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
        body: JSON.stringify({ email, password, next: nextPath }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "PENDING") setError(t("pendingLogin"));
        else if (data.error === "REJECTED") setError(t("rejectedMsg"));
        else if (data.error === "SUSPENDED") setError(t("suspendedMsg"));
        else setError(t("loginError"));
        return;
      }
      router.push(data.redirect || nextPath || "/dashboard/student");
      router.refresh();
    } catch {
      setError(t("genericError"));
    } finally {
      setLoading(false);
    }
  }

  function switchMode(next: "login" | "register") {
    setError(null);
    setMode(next);
  }

  return (
    <div id="auth" className="auth-card auth-card--panel">
      <div className="auth-card-sheen" aria-hidden="true" />
      <div className="auth-switch" role="tablist" aria-label={t("login")}>
        <span className={`auth-switch-thumb ${mode === "register" ? "is-right" : ""}`} aria-hidden="true" />
        <button
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          onClick={() => switchMode("login")}
          className={`auth-switch-btn ${mode === "login" ? "is-active" : ""}`}
        >
          {t("login")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "register"}
          onClick={() => switchMode("register")}
          className={`auth-switch-btn ${mode === "register" ? "is-active" : ""}`}
        >
          {t("register")}
        </button>
      </div>

      {mode === "login" ? (
        <form key="login" onSubmit={onLogin} className="auth-panel-enter auth-form">
          <div className="auth-panel-head">
            <span className="auth-kicker">
              <span className="auth-kicker-dot" />
              {t("brand")}
            </span>
            <h2 className="auth-title">{t("welcomeBack")}</h2>
            <p className="auth-subtitle">{t("loginSubtitle")}</p>
          </div>

          {error && <div className="alert alert-error auth-alert">{error}</div>}

          <div className="auth-stack">
            <AuthField label={t("email")} icon="mail">
              <input
                className="input auth-input"
                type="email"
                dir="ltr"
                placeholder=" "
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </AuthField>
            <AuthField label={t("password")} icon="lock">
              <input
                className="input auth-input"
                type="password"
                dir="ltr"
                placeholder=" "
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </AuthField>
          </div>

          <div className="auth-row text-sm">
            <label className="flex items-center gap-2 text-[#556763] cursor-pointer">
              <input type="checkbox" className="accent-[#1f5f4a]" />
              <span>{t("remember")}</span>
            </label>
            <span className="text-[#6a7d76]">{t("forgot")}</span>
          </div>

          <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
            <span>{loading ? t("loggingIn") : t("loginBtn")}</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>

          <p className="auth-foot text-sm text-center">
            {t("noAccount")}{" "}
            <button type="button" onClick={() => switchMode("register")} className="auth-link">
              {t("createAccount")}
            </button>
          </p>
        </form>
      ) : (
        <div key="register" className="auth-panel-enter auth-form">
          <div className="auth-panel-head">
            <span className="auth-kicker">
              <span className="auth-kicker-dot" />
              {t("brand")}
            </span>
            <h2 className="auth-title">{t("createAccount")}</h2>
            <p className="auth-subtitle">{t("fillInfo")}</p>
          </div>

          <p className="auth-section-label">{t("iAm")}</p>
          <div className="auth-role-grid">
            <a href="/register/teacher" className="auth-role-card">
              <span className="auth-role-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 20a8 8 0 0 1 16 0" />
                  <path d="M17 8h4m-2-2v4" />
                </svg>
              </span>
              <span className="auth-role-body">
                <span className="auth-role-title">{t("teacher")}</span>
                <span className="auth-role-desc">{t("teacherDesc")}</span>
              </span>
              <span className="auth-role-arrow" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </a>
            <a href="/register/student" className="auth-role-card">
              <span className="auth-role-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M3 7l9-4 9 4-9 4-9-4Z" />
                  <path d="M7 10v5c0 1.7 2.2 3 5 3s5-1.3 5-3v-5" />
                </svg>
              </span>
              <span className="auth-role-body">
                <span className="auth-role-title">{t("student")}</span>
                <span className="auth-role-desc">{t("studentDesc")}</span>
              </span>
              <span className="auth-role-arrow" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </a>
          </div>

          <p className="auth-foot text-sm text-center">
            {t("haveAccount")}{" "}
            <button type="button" onClick={() => switchMode("login")} className="auth-link">
              {t("login")}
            </button>
          </p>
        </div>
      )}
    </div>
  );
}
