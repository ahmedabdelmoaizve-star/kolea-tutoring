"use client";

import { useEffect, useRef } from "react";

/**
 * Layered animated background used exclusively on authentication pages.
 * Reacts subtly to pointer position on fine-pointer devices.
 */
export function AuthAtmosphere() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduced.matches) return;

    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let frame = 0;

    function onMove(e: MouseEvent) {
      tx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      ty = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    }

    function tick() {
      cx += (tx - cx) * 0.05;
      cy += (ty - cy) * 0.05;
      el!.style.setProperty("--mx", cx.toFixed(3));
      el!.style.setProperty("--my", cy.toFixed(3));
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("mousemove", onMove);
      el.style.removeProperty("--mx");
      el.style.removeProperty("--my");
    };
  }, []);

  return (
    <div className="auth-atmosphere" ref={ref} aria-hidden="true">
      <div className="auth-aurora" />
      <div className="auth-mesh" />
      <div className="auth-orb auth-orb-a" />
      <div className="auth-orb auth-orb-b" />
      <div className="auth-orb auth-orb-c" />
      <div className="auth-spark auth-spark-a" />
      <div className="auth-spark auth-spark-b" />
      <div className="auth-spark auth-spark-c" />
    </div>
  );
}
