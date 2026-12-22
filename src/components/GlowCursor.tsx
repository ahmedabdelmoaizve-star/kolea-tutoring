"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const INTERACTIVE = "button, a, input, select, textarea, label, [role='button']";

export function GlowCursor() {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const el = ref.current;
    if (!el) return;

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reducedMotion.matches) return;
    document.body.classList.add("has-glow-cursor");

    let targetX = -120;
    let targetY = -120;
    let currentX = -120;
    let currentY = -120;
    let visible = false;
    let frame = 0;

    const setPos = (x: number, y: number) => {
      // clientX/clientY are viewport coordinates; the cursor is fixed to the viewport.
      targetX = x;
      targetY = y;
      if (!visible) {
        visible = true;
        currentX = targetX;
        currentY = targetY;
        el.classList.add("is-visible");
      }
    };

    function onPointerMove(e: PointerEvent) {
      if (e.pointerType && e.pointerType !== "mouse") return;
      setPos(e.clientX, e.clientY);
      const target = e.target as HTMLElement | null;
      el!.classList.toggle("is-hover", Boolean(target?.closest?.(INTERACTIVE)));
    }

    // Fallback for environments not dispatching pointer events as expected.
    function onMouseMove(e: MouseEvent) {
      setPos(e.clientX, e.clientY);
      const target = e.target as HTMLElement | null;
      el!.classList.toggle("is-hover", Boolean(target?.closest?.(INTERACTIVE)));
    }

    function onLeave() {
      el!.classList.remove("is-visible", "is-hover", "is-pressed");
      visible = false;
    }

    function onEnter() {
      // becomes visible on next move
    }

    function onDown(e: PointerEvent) {
      if (e.pointerType && e.pointerType !== "mouse") return;
      el!.classList.add("is-pressed");
    }

    function onUp() {
      el!.classList.remove("is-pressed");
    }

    function onPreferenceChange() {
      if (!finePointer.matches || reducedMotion.matches) {
        el!.classList.remove("is-visible", "is-hover", "is-pressed");
        document.body.classList.remove("has-glow-cursor");
        visible = false;
      } else {
        document.body.classList.add("has-glow-cursor");
      }
    }

    function tick() {
      // Smooth interpolation for natural movement.
      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;
      el!.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("pointerdown", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    window.addEventListener("blur", onUp);
    window.addEventListener("blur", onLeave);
    document.addEventListener("mouseenter", onEnter);
    finePointer.addEventListener("change", onPreferenceChange);
    reducedMotion.addEventListener("change", onPreferenceChange);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("pointerdown", onPointerMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("blur", onUp);
      window.removeEventListener("blur", onLeave);
      document.removeEventListener("mouseenter", onEnter);
      finePointer.removeEventListener("change", onPreferenceChange);
      reducedMotion.removeEventListener("change", onPreferenceChange);
      el.classList.remove("is-visible", "is-hover", "is-pressed");
      el.style.transform = "";
      document.body.classList.remove("has-glow-cursor");
    };
  }, [mounted]);

  if (!mounted) return null;
  return createPortal(<div ref={ref} className="glow-cursor" aria-hidden="true" />, document.body);
}
