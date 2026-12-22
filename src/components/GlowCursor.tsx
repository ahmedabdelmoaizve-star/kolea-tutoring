"use client";

import { useEffect, useRef } from "react";

const INTERACTIVE = "button, a, input, select, textarea, label, [role='button']";

export function GlowCursor() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reducedMotion.matches) return;

    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let visible = false;
    let frame = 0;

    function onMove(e: MouseEvent) {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!visible) {
        visible = true;
        currentX = targetX;
        currentY = targetY;
        el!.classList.add("is-visible");
      }
      const target = e.target as HTMLElement | null;
      el!.classList.toggle("is-hover", Boolean(target?.closest?.(INTERACTIVE)));
    }

    function onLeave() {
      el!.classList.remove("is-visible");
    }

    function onEnter() {
      if (visible) el!.classList.add("is-visible");
    }

    function onPreferenceChange() {
      if (!finePointer.matches || reducedMotion.matches) {
        el!.classList.remove("is-visible", "is-hover");
      }
    }

    function tick() {
      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;
      el!.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    document.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    document.addEventListener("mouseenter", onEnter);
    finePointer.addEventListener("change", onPreferenceChange);
    reducedMotion.addEventListener("change", onPreferenceChange);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("mouseenter", onEnter);
      finePointer.removeEventListener("change", onPreferenceChange);
      reducedMotion.removeEventListener("change", onPreferenceChange);
      el.classList.remove("is-visible", "is-hover");
      el.style.transform = "";
    };
  }, []);

  return <div ref={ref} className="glow-cursor" aria-hidden="true" />;
}
