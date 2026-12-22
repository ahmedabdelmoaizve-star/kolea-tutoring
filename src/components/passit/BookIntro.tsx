"use client";

import { useEffect, useRef, useState } from "react";

type Props = { onDone: () => void; autoPlaySound?: boolean };

/**
 * Synthesized book sounds (no external assets).
 * Scheduled to match the cover lift + individual page turns.
 */
function createBookSound() {
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtx) return null;
  const ctx: AudioContext = new AudioCtx();
  const master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(ctx.destination);

  const now = () => ctx.currentTime;

  const noiseBurst = (at: number, dur: number, freq: number, q: number, gain: number, freqEnd?: number) => {
    const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / data.length;
      // Paper-like envelope: quick attack, textured body, soft tail.
      const env = Math.pow(Math.sin(t * Math.PI), 0.7);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(freq, at);
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, freqEnd ?? freq * 0.55), at + dur);
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + Math.min(0.04, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(filter).connect(g).connect(master);
    src.start(at);
    src.stop(at + dur + 0.02);
  };

  const tone = (at: number, freq: number, dur: number, gain: number, type: OscillatorType = "sine") => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(g).connect(master);
    osc.start(at);
    osc.stop(at + dur + 0.02);
  };

  const play = () => {
    const t0 = now() + 0.05;
    // Cover lift: low soft thump + paper friction.
    noiseBurst(t0, 0.32, 420, 0.7, 0.14, 180);
    tone(t0, 110, 0.25, 0.03, "triangle");

    // Page turns (5 pages) - each has a whoosh + paper texture.
    const pageTimes = [0.72, 1.12, 1.52, 1.92, 2.32];
    pageTimes.forEach((offset, i) => {
      const t = t0 + offset;
      noiseBurst(t, 0.24, 2200 - i * 120, 1.1, 0.11, 700);
      noiseBurst(t + 0.03, 0.18, 3200, 0.8, 0.045, 1200);
    });

    // Final settle / book fully open.
    const end = t0 + 2.95;
    noiseBurst(end, 0.28, 520, 0.6, 0.08, 180);
    tone(end, 196, 1.4, 0.018, "sine");
    tone(end, 293.66, 1.2, 0.012, "sine");
    tone(end + 0.02, 392, 1.0, 0.009, "sine");
  };

  return {
    ctx,
    play: async () => {
      try {
        if (ctx.state === "suspended") await ctx.resume();
        play();
      } catch {
        /* audio optional */
      }
    },
    close: () => { try { ctx.close(); } catch {} },
  };
}

export function BookIntro({ onDone, autoPlaySound = true }: Props) {
  const [muted, setMuted] = useState(false);
  const [closing, setClosing] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const doneRef = useRef(false);
  const soundRef = useRef<ReturnType<typeof createBookSound>>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      try { sessionStorage.setItem("passit_intro_seen", "1"); } catch {}
      onDone();
      return;
    }

    try { sessionStorage.setItem("passit_intro_seen", "1"); } catch {}

    const sound = createBookSound();
    soundRef.current = sound;

    const startSound = async () => {
      if (startedRef.current || !sound || muted) return;
      startedRef.current = true;
      await sound.play();
    };

    if (autoPlaySound) {
      // Try to play; if blocked by autoplay policy, show a tap hint.
      startSound().catch(() => setNeedsTap(true));
      // Detect blocked state.
      window.setTimeout(() => {
        if (sound?.ctx.state === "suspended") setNeedsTap(true);
      }, 120);
    } else {
      setNeedsTap(true);
    }

    const timer = window.setTimeout(finish, 4200);
    return () => {
      window.clearTimeout(timer);
      sound?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function enableSound() {
    const sound = soundRef.current;
    if (!sound) return;
    try {
      if (sound.ctx.state === "suspended") await sound.ctx.resume();
      if (!startedRef.current && !muted) {
        startedRef.current = true;
        await sound.play();
      }
      setNeedsTap(false);
    } catch {}
  }

  function finish() {
    if (doneRef.current) return;
    doneRef.current = true;
    setClosing(true);
    window.setTimeout(onDone, 520);
  }

  async function handleSkip() {
    await enableSound().catch(() => {});
    finish();
  }

  async function toggleMute() {
    const next = !muted;
    setMuted(next);
    const sound = soundRef.current;
    if (!sound) return;
    try {
      if (next) {
        await sound.ctx.suspend();
      } else {
        await sound.ctx.resume();
        if (!startedRef.current) {
          startedRef.current = true;
          await sound.play();
        }
      }
    } catch {}
  }

  const onStageInteract = async () => {
    if (needsTap) await enableSound();
  };

  return (
    <div className={`passit-intro ${closing ? "is-closing" : ""}`} role="dialog" aria-label="Pass It intro" onPointerDown={onStageInteract}>
      <div className="passit-intro-light" />
      <div className="passit-intro-dust passit-intro-dust-a" />
      <div className="passit-intro-dust passit-intro-dust-b" />

      <div className="passit-intro-camera">
        <div className="passit-book" aria-hidden="true">
          <div className="passit-book-shadow" />
          <div className="passit-book-base">
            <div className="passit-book-base-page" />
          </div>

          {/* Right-side page stack (revealed as cover/pages turn) */}
          <div className="passit-book-spread passit-book-spread-right">
            <div className="passit-spread-lines" />
            <div className="passit-spread-glow" />
          </div>

          {/* Left-side interior (visible when book opens) */}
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

          {/* Turning pages, top-most turns first */}
          <div className="passit-book-page passit-book-page-5">
            <div className="passit-page-face passit-page-front"><div className="passit-page-lines" /></div>
            <div className="passit-page-face passit-page-back"><div className="passit-page-lines" /></div>
          </div>
          <div className="passit-book-page passit-book-page-4">
            <div className="passit-page-face passit-page-front"><div className="passit-page-lines" /></div>
            <div className="passit-page-face passit-page-back"><div className="passit-page-lines" /></div>
          </div>
          <div className="passit-book-page passit-book-page-3">
            <div className="passit-page-face passit-page-front"><div className="passit-page-lines" /></div>
            <div className="passit-page-face passit-page-back"><div className="passit-page-lines" /></div>
          </div>
          <div className="passit-book-page passit-book-page-2">
            <div className="passit-page-face passit-page-front"><div className="passit-page-lines" /></div>
            <div className="passit-page-face passit-page-back"><div className="passit-page-lines" /></div>
          </div>
          <div className="passit-book-page passit-book-page-1">
            <div className="passit-page-face passit-page-front"><div className="passit-page-lines" /></div>
            <div className="passit-page-face passit-page-back"><div className="passit-page-lines" /></div>
          </div>

          {/* Front cover */}
          <div className="passit-book-cover">
            <div className="passit-cover-face passit-cover-front">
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
            <div className="passit-cover-face passit-cover-back" />
          </div>

          <div className="passit-book-spine" />
        </div>
      </div>

      <div className="passit-intro-caption">Opening knowledge, together</div>

      {needsTap && !muted && (
        <button type="button" className="passit-sound-enable" onClick={enableSound}>
          Enable sound
        </button>
      )}

      <div className="passit-intro-controls">
        <button type="button" className="passit-intro-mute" onClick={toggleMute} aria-label="Toggle sound">
          {muted ? "Sound off" : "Sound on"}
        </button>
        <button type="button" className="passit-intro-skip" onClick={handleSkip}>
          Skip intro →
        </button>
      </div>
    </div>
  );
}
