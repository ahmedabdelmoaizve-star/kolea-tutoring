"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";
import { SiteHeader } from "@/components/SiteHeader";
import { AuthPanel } from "@/components/AuthPanel";
import { AuthAtmosphere } from "@/components/AuthAtmosphere";
import { AuthHeroVisual } from "@/components/AuthHeroVisual";
import { useI18n } from "@/lib/i18n";

const LoginCube = dynamic(() => import("@/components/LoginCube").then((m) => m.LoginCube), { ssr: false });

export default function Home() {
  const { t } = useI18n();

  const features = [
    {
      title: t("feature1Title"),
      desc: t("feature1Desc"),
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m20 6-11 11-5-5" /></svg>
      ),
    },
    {
      title: t("feature2Title"),
      desc: t("feature2Desc"),
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 19h16"/><path d="M7 16V8"/><path d="M12 16V5"/><path d="M17 16v-7"/></svg>
      ),
    },
    {
      title: t("feature3Title"),
      desc: t("feature3Desc"),
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/></svg>
      ),
    },
  ];

  const steps = [
    { n: "01", title: t("step1"), desc: t("step1d") },
    { n: "02", title: t("step2"), desc: t("step2d") },
    { n: "03", title: t("step3"), desc: t("step3d") },
  ];

  return (
    <div className="auth-page page-bg min-h-screen">
      <AuthAtmosphere />
      <SiteHeader />

      <main className="container-shell auth-main">
        <div className="auth-grid">
          <section className="auth-hero">
            <div className="auth-hero-content">
              <span className="auth-badge reveal">
                <span className="auth-badge-pulse" />
                {t("heroBadge")}
              </span>

              <div className="auth-emblem reveal reveal-delay-1">
                <div className="auth-emblem-ring" />
                <span className="logo-animated-wrap rounded-[28px]"><img src="/brand-photo.jpg" alt="EduPlus" className="auth-emblem-photo logo-animated" /></span>
                <div className="auth-emblem-meta">
                  <span className="auth-emblem-name">{t("brand")}</span>
                  <span className="auth-emblem-line" />
                  <span className="auth-emblem-sub">{t("statsTitle")}</span>
                </div>
              </div>

              <h1 className="auth-headline reveal reveal-delay-2">{t("tagline")}</h1>
              <p className="auth-lead reveal reveal-delay-3">{t("heroDesc")}</p>

              <AuthHeroVisual />

              <div className="auth-features reveal reveal-delay-4">
                {features.map((f) => (
                  <div key={f.title} className="auth-feature">
                    <span className="auth-feature-icon">{f.icon}</span>
                    <div>
                      <div className="auth-feature-title">{f.title}</div>
                      <p className="auth-feature-desc">{f.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="auth-steps reveal reveal-delay-4">
                <p className="auth-steps-title">{t("howItWorks")}</p>
                <div className="auth-steps-row">
                  {steps.map((s) => (
                    <div key={s.n} className="auth-step">
                      <span className="auth-step-num">{s.n}</span>
                      <div>
                        <div className="auth-step-title">{s.title}</div>
                        <div className="auth-step-desc">{s.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="auth-side reveal reveal-delay-2">
            <div className="login-cube-wrap" aria-hidden="true">
              <LoginCube />
            </div>
            <Suspense fallback={<div className="auth-card auth-card--panel" />}>
              <AuthPanel />
            </Suspense>
            <p className="auth-side-note">
              {t("statsTitle")} — Pôle Universitaire de Koléa
            </p>
          </section>
        </div>
      </main>

      <footer className="auth-footer">
        <div className="container-shell auth-footer-inner">
          <span>{t("footer")}</span>
          <span className="auth-footer-subjects">Analyse • Algèbre • Comptabilité • Économie • Analyse financière • Probabilité • Statistiques</span>
        </div>
      </footer>
    </div>
  );
}
