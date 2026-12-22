"use client";

import { useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n";
import { SUBJECTS } from "@/lib/constants";

/** Subtle 3D floating educational composition for the authentication hero. */
export function AuthHeroVisual() {
  const { t, lang } = useI18n();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduced.matches) return;

    let frame = 0;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;

    function onMove(e: MouseEvent) {
      const rect = el!.getBoundingClientRect();
      tx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      ty = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    }

    function onLeave() {
      tx = 0;
      ty = 0;
    }

    function tick() {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      el!.style.setProperty("--rx", (-cy * 7).toFixed(2) + "deg");
      el!.style.setProperty("--ry", (cx * 9).toFixed(2) + "deg");
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    el.addEventListener("mousemove", onMove, { passive: true });
    el.addEventListener("mouseleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
      el.style.removeProperty("--rx");
      el.style.removeProperty("--ry");
    };
  }, []);

  const pills = SUBJECTS.slice(0, 4);

  return (
    <div className="auth-deck" ref={ref} aria-hidden="true">
      <div className="auth-deck-glow" />
      <div className="auth-deck-stage">
        <div className="auth-deck-card auth-deck-back" />
        <div className="auth-deck-card auth-deck-mid" />
        <div className="auth-deck-card auth-deck-front">
          <div className="auth-deck-top">
            <div className="auth-deck-brand">
              <img src="/brand-photo.jpg" alt="" className="auth-deck-logo" />
              <div>
                <div className="auth-deck-brand-name">{t("brand")}</div>
                <div className="auth-deck-brand-sub">{t("heroBadge")}</div>
              </div>
            </div>
            <div className="auth-ring" title={t("statsTitle")}>
              <svg viewBox="0 0 48 48">
                <circle className="auth-ring-track" cx="24" cy="24" r="19" />
                <circle className="auth-ring-value" cx="24" cy="24" r="19" />
              </svg>
              <span className="auth-ring-dot" />
            </div>
          </div>
          <div className="auth-deck-divider" />
          <div className="auth-deck-pills">
            {pills.map((s) => (
              <span key={s.slug} className="auth-deck-pill">
                <span className="auth-deck-pill-dot" />
                {lang === "ar" ? s.nameAr : s.nameFr}
              </span>
            ))}
          </div>
          <div className="auth-deck-bar">
            <span className="auth-deck-bar-fill" />
          </div>
        </div>
        <div className="auth-deck-float auth-deck-float-a">
          <span className="auth-float-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m20 6-11 11-5-5" />
            </svg>
          </span>
          <span>{t("feature1Title")}</span>
        </div>
        <div className="auth-deck-float auth-deck-float-b">
          <span className="auth-float-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 3 20 7l-8 4-8-4 8-4Z" />
              <path d="m6 9 6 3 6-3" />
            </svg>
          </span>
          <span>{t("feature2Title")}</span>
        </div>
      </div>
    </div>
  );
}
