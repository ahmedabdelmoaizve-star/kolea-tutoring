"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";

const SEEN_KEY = "eduplus_intro_seen";

export function LogoIntro() {
  const { lang } = useI18n();
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(SEEN_KEY) === "1") return;
    } catch {
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      try { localStorage.setItem(SEEN_KEY, "1"); } catch {}
      return;
    }
    setShow(true);
    const t = window.setTimeout(() => finish(), 3200);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function finish() {
    setLeaving(true);
    try { localStorage.setItem(SEEN_KEY, "1"); } catch {}
    window.setTimeout(() => setShow(false), 700);
  }

  if (!show) return null;

  return (
    <div className={`brand-intro ${leaving ? "is-leaving" : ""}`} role="dialog" aria-label="EduPlus intro" aria-hidden={leaving ? "true" : "false"}>
      <div className="brand-intro-bg" aria-hidden="true">
        <span className="brand-intro-orb brand-intro-orb-a" />
        <span className="brand-intro-orb brand-intro-orb-b" />
        <span className="brand-intro-grid" />
      </div>

      <div className="brand-intro-center">
        <div className="brand-intro-logo-stage">
          <div className="brand-intro-ring brand-intro-ring-outer" aria-hidden="true" />
          <div className="brand-intro-ring brand-intro-ring-inner" aria-hidden="true" />
          <div className="brand-intro-glow" aria-hidden="true" />
          <div className="brand-intro-logo-wrap">
            <img
              src="/brand-photo.jpg"
              alt="EduPlus"
              className="brand-intro-logo"
              width={160}
              height={160}
              decoding="async"
            />
            <span className="brand-intro-sheen" aria-hidden="true" />
          </div>
        </div>

        <div className="brand-intro-wordmark">
          <span className="brand-intro-name">EduPlus</span>
          <span className="brand-intro-line" aria-hidden="true" />
          <span className="brand-intro-tag">Pôle Universitaire de Koléa</span>
        </div>
      </div>

      <button type="button" className="brand-intro-skip" onClick={finish}>
        {lang === "ar" ? "تخطي" : lang === "en" ? "Skip" : "Passer"}
      </button>
    </div>
  );
}
