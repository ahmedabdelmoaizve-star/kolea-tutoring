"use client";

import { useEffect, useRef, useState } from "react";

type Props = { onDone: () => void };

/** Synthesized, subtle paper-turn + warm cinematic swell (no external assets). */
function playPageSound() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});

    // Soft paper rustle: short filtered noise burst
    const duration = 0.55;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const env = Math.sin((i / data.length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.22;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1400, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + duration);
    filter.Q.value = 0.8;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    nGain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.12);
    nGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    noise.connect(filter).connect(nGain).connect(ctx.destination);
    noise.start(ctx.currentTime + 0.35);

    // Warm cinematic chord swell
    [196, 293.66, 392].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.028 / (idx + 1), ctx.currentTime + 1.1);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 3.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + 0.2);
      osc.stop(ctx.currentTime + 3.3);
    });

    window.setTimeout(() => ctx.close().catch(() => {}), 3600);
  } catch {
    // Audio is optional; never block the experience.
  }
}

export function BookIntro({ onDone }: Props) {
  const [muted, setMuted] = useState(false);
  const [closing, setClosing] = useState(false);
  const doneRef = useRef(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      sessionStorage.setItem("passit_intro_seen", "1");
      onDone();
      return;
    }

    try {
      sessionStorage.setItem("passit_intro_seen", "1");
    } catch {}
    if (!muted) playPageSound();

    const timer = window.setTimeout(finish, 3200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function finish() {
    if (doneRef.current) return;
    doneRef.current = true;
    setClosing(true);
    window.setTimeout(onDone, 520);
  }

  return (
    <div className={`passit-intro ${closing ? "is-closing" : ""}`} role="dialog" aria-label="Pass It intro">
      <div className="passit-intro-light" />
      <div className="passit-intro-camera">
        <div className="passit-book">
          <div className="passit-book-shadow" />
          <div className="passit-book-spine" />
          <div className="passit-book-page passit-book-page-1">
            <div className="passit-page-lines" />
          </div>
          <div className="passit-book-page passit-book-page-2">
            <div className="passit-page-lines" />
          </div>
          <div className="passit-book-cover">
            <div className="passit-cover-frame">
              <div className="passit-cover-mark">
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M12 6.5C9.8 5 6.5 4.6 3 5.2v13c3.5-.6 6.8-.2 9 1.3 2.2-1.5 5.5-1.9 9-1.3v-13c-3.5-.6-6.8-.2-9 1.3Z" />
                  <path d="M12 6.5v13" />
                </svg>
              </div>
              <div className="passit-cover-title">Pass It</div>
              <div className="passit-cover-sub">Knowledge Is Better When Shared</div>
              <div className="passit-cover-rule" />
            </div>
          </div>
          <div className="passit-book-inside">
            <div className="passit-book-inside-l">
              <span className="passit-inside-glyph">✦</span>
              <span>Share</span>
            </div>
            <div className="passit-book-inside-r">
              <span>Inspire</span>
              <span className="passit-inside-glyph">✦</span>
            </div>
          </div>
        </div>
      </div>

      <div className="passit-intro-caption">Opening knowledge, together</div>

      <div className="passit-intro-controls">
        <button type="button" className="passit-intro-mute" onClick={() => setMuted((m) => !m)} aria-label="Toggle sound">
          {muted ? "Sound off" : "Sound on"}
        </button>
        <button type="button" className="passit-intro-skip" onClick={finish}>
          Skip intro →
        </button>
      </div>
    </div>
  );
}
