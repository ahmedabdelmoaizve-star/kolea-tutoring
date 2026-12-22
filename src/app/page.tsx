"use client";

import { SiteHeader } from "@/components/SiteHeader";
import { AuthPanel } from "@/components/AuthPanel";
import { GlowCursor } from "@/components/GlowCursor";
import { useI18n } from "@/lib/i18n";

export default function Home() {
  const { t } = useI18n();

  const features = [
    {
      title: t("feature1Title"),
      desc: t("feature1Desc"),
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3 20 7l-8 4-8-4 8-4Z"/><path d="m6 9 6 3 6-3"/><path d="M6 13l6 3 6-3"/></svg>
      ),
    },
    {
      title: t("feature2Title"),
      desc: t("feature2Desc"),
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 19h16"/><path d="M7 16V8"/><path d="M12 16V5"/><path d="M17 16v-7"/></svg>
      ),
    },
    {
      title: t("feature3Title"),
      desc: t("feature3Desc"),
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/></svg>
      ),
    },
  ];

  const steps = [
    { n: "01", title: t("step1"), desc: t("step1d") },
    { n: "02", title: t("step2"), desc: t("step2d") },
    { n: "03", title: t("step3"), desc: t("step3d") },
  ];

  return (
    <div className="page-bg min-h-screen">
      <GlowCursor />
      <SiteHeader />

      <main className="container-shell py-10 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
          <section className="pt-2 lg:pt-8 hero-glow reveal">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#e8f3ee] text-[#1f5f4a] px-4 py-2 text-sm font-semibold mb-6 reveal reveal-delay-1">
              <span className="h-2 w-2 rounded-full bg-[#2e8b63]" />
              {t("heroBadge")}
            </span>
            <div className="flex items-center gap-5 mb-5 reveal reveal-delay-1">
              <img src="/brand-photo.jpg" alt="EduPlus" className="h-20 w-20 sm:h-24 sm:w-24 rounded-2xl object-cover border border-[#d7e5df] shadow-sm bg-white float-soft" />
              <div className="text-sm text-[#5b6f69] max-w-xs">{t("brand")}</div>
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight tracking-tight text-[#173b30] max-w-xl reveal reveal-delay-2">
              {t("tagline")}
            </h1>
            <p className="mt-5 text-lg text-[#5b6f69] max-w-xl leading-relaxed reveal reveal-delay-3">
              {t("heroDesc")}
            </p>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 reveal reveal-delay-4">
              {features.map((f) => (
                <div key={f.title} className="card p-4 reveal">
                  <div className="h-10 w-10 rounded-xl bg-[#eef7f3] text-[#1f5f4a] flex items-center justify-center mb-3">
                    {f.icon}
                  </div>
                  <div className="font-bold text-[#1f3e34] text-sm">{f.title}</div>
                  <p className="text-xs text-[#667873] mt-1 leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-10 hidden lg:block reveal reveal-delay-4">
              <p className="text-sm font-bold text-[#2f5a4c] mb-4">{t("howItWorks")}</p>
              <div className="space-y-4">
                {steps.map((s) => (
                  <div key={s.n} className="flex gap-4 items-start">
                    <div className="h-10 w-10 rounded-xl bg-white border border-[#d7e5df] flex items-center justify-center font-extrabold text-[#1f5f4a] text-sm shrink-0">
                      {s.n}
                    </div>
                    <div>
                      <div className="font-semibold text-[#203d34]">{s.title}</div>
                      <div className="text-sm text-[#667873]">{s.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="lg:pt-4 reveal reveal-delay-2">
            <AuthPanel />
            <p className="text-xs text-[#6d7f79] mt-4 px-2 leading-relaxed text-center">
              {t("statsTitle")} — Pôle Universitaire de Koléa
            </p>
          </section>
        </div>
      </main>

      <footer className="border-t border-[#dbe7e2] mt-10">
        <div className="container-shell py-6 text-sm text-[#6a7d76] flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>{t("footer")}</span>
          <span className="font-medium text-[#4f6a60]">Analyse • Algèbre • Comptabilité • Économie • Analyse financière • Probabilité • Statistiques</span>
        </div>
      </footer>
    </div>
  );
}
