"use client";

import { useEffect, useRef, useState } from "react";

type Props = { onDone: () => void };

/**
 * Synthesized book-opening sound (no external assets).
 * A single cover-lift + soft settle, synchronized with the cover animation.
 */
function createBookSound() {
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtx) return null;
  const ctx: AudioContext = new AudioCtx();
  const master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(ctx.destination);

  const play = () => {
    const t0 = ctx.currentTime + 0.05;

    // Cover lift: low soft thump + paper friction.
    const noiseDur = 0.42;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * noiseDur), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / data.length;
      const env = Math.pow(Math.sin(t * Math.PI), 0.75);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(520, t0);
    filter.frequency.exponentialRampToValueAtTime(180, t0 + noiseDur);
    filter.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + noiseDur);
    src.connect(filter).connect(g).connect(master);
    src.start(t0);
    src.stop(t0 + noiseDur + 0.02);

    // Soft body thump.
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(120, t0);
    osc.frequency.exponentialRampToValueAtTime(70, t0 + 0.22);
    og.gain.setValueAtTime(0.0001, t0);
    og.gain.exponentialRampToValueAtTime(0.035, t0 + 0.03);
    og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
    osc.connect(og).connect(master);
    osc.start(t0);
    osc.stop(t0 + 0.3);

    // Final settle when fully open.
    const end = t0 + 1.35;
    const endBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.22), ctx.sampleRate);
    const endData = endBuf.getChannelData(0);
    for (let i = 0; i < endData.length; i++) {
      const t = i / endData.length;
      endData[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI) * 0.35;
    }
    const endSrc = ctx.createBufferSource();
    endSrc.buffer = endBuf;
    const endFilter = ctx.createBiquadFilter();
    endFilter.type = "lowpass";
    endFilter.frequency.value = 700;
    const endGain = ctx.createGain();
    endGain.gain.setValueAtTime(0.0001, end);
    endGain.gain.exponentialRampToValueAtTime(0.07, end + 0.02);
    endGain.gain.exponentialRampToValueAtTime(0.0001, end + 0.22);
    endSrc.connect(endFilter).connect(endGain).connect(master);
    endSrc.start(end);
    endSrc.stop(end + 0.24);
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

export function BookIntro({ onDone }: Props) {
  const [muted, setMuted] = useState(false);
  const [closing, setClosing] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const doneRef = useRef(false);
  const soundRef = useRef<ReturnType<typeof createBookSound>>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      onDone();
      return;
    }

    const sound = createBookSound();
    soundRef.current = sound;

    const startSound = async () => {
      if (startedRef.current || !sound || muted) return;
      startedRef.current = true;
      await sound.play();
    };

    startSound().catch(() => setNeedsTap(true));
    window.setTimeout(() => {
      if (sound?.ctx.state === "suspended") setNeedsTap(true);
    }, 120);

    // Cover opens, brief hold, then enter Pass It.
    const timer = window.setTimeout(finish, 2600);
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
    window.setTimeout(onDone, 450);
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

      <div className="passit-intro-camera">
        <div className="passit-book" aria-hidden="true">
          <div className="passit-book-shadow" />
          <div className="passit-book-base">
            <div className="passit-book-base-page" />
          </div>

          {/* Open spread revealed under the cover */}
          <div className="passit-book-spread passit-book-spread-right">
            <div className="passit-spread-lines" />
            <div className="passit-spread-glow" />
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

          {/* Front cover opens like a real book */}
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
