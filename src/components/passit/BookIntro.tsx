"use client";

import { useEffect, useRef, useState } from "react";

type Props = { onDone: () => void };

function playTreasureDiscovery(volume: number) {
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtx) return null;
  const ctx: AudioContext = new AudioCtx();
  const master = ctx.createGain();
  master.gain.value = volume;
  master.connect(ctx.destination);

  const t0 = ctx.currentTime + 0.02;

  // Soft rising shimmer leading into the reveal.
  const rise = ctx.createOscillator();
  const riseGain = ctx.createGain();
  rise.type = "triangle";
  rise.frequency.setValueAtTime(330, t0);
  rise.frequency.exponentialRampToValueAtTime(660, t0 + 0.28);
  riseGain.gain.setValueAtTime(0.0001, t0);
  riseGain.gain.exponentialRampToValueAtTime(0.03, t0 + 0.08);
  riseGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
  rise.connect(riseGain).connect(master);
  rise.start(t0);
  rise.stop(t0 + 0.36);

  // Magical treasure chime at full open.
  const sparkleFreqs = [783.99, 987.77, 1174.66, 1567.98]; // G5 B5 D6 G6
  sparkleFreqs.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t0 + 0.08 + i * 0.035);
    og.gain.setValueAtTime(0.0001, t0 + 0.08 + i * 0.035);
    og.gain.exponentialRampToValueAtTime(0.055, t0 + 0.1 + i * 0.035);
    og.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.5 + i * 0.05);
    osc.connect(og).connect(master);
    osc.start(t0 + 0.08 + i * 0.035);
    osc.stop(t0 + 1.6 + i * 0.05);
  });

  // Soft cinematic shimmer.
  const shimmerDur = 0.8;
  const sh = ctx.createBuffer(1, Math.floor(ctx.sampleRate * shimmerDur), ctx.sampleRate);
  const shData = sh.getChannelData(0);
  for (let i = 0; i < shData.length; i++) {
    const t = i / shData.length;
    shData[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2) * 0.14;
  }
  const shSrc = ctx.createBufferSource();
  shSrc.buffer = sh;
  const shFilter = ctx.createBiquadFilter();
  shFilter.type = "highpass";
  shFilter.frequency.value = 2400;
  const shGain = ctx.createGain();
  shGain.gain.setValueAtTime(0.0001, t0 + 0.08);
  shGain.gain.exponentialRampToValueAtTime(0.05, t0 + 0.12);
  shGain.gain.exponentialRampToValueAtTime(0.0001, t0 + shimmerDur);
  shSrc.connect(shFilter).connect(shGain).connect(master);
  shSrc.start(t0 + 0.08);
  shSrc.stop(t0 + shimmerDur + 0.02);

  return ctx;
}

export function BookIntro({ onDone }: Props) {
  const [muted, setMuted] = useState(false);
  const [closing, setClosing] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const doneRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const treasureCtxRef = useRef<AudioContext | null>(null);
  const treasureTimerRef = useRef<number | null>(null);
  const startedRef = useRef(false);
  const mutedRef = useRef(false);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      onDone();
      return;
    }

    const audio = new Audio("/sounds/book-open.wav");
    audio.preload = "auto";
    audio.volume = 0.82;
    audioRef.current = audio;

    const scheduleTreasure = () => {
      if (treasureTimerRef.current) window.clearTimeout(treasureTimerRef.current);
      // Cover finishes opening around ~1.7s (0.28s delay + 1.45s animation).
      treasureTimerRef.current = window.setTimeout(() => {
        if (mutedRef.current) return;
        try {
          treasureCtxRef.current?.close().catch(() => {});
        } catch {}
        treasureCtxRef.current = playTreasureDiscovery(0.75);
      }, 1650);
    };

    const startSound = async () => {
      if (startedRef.current || !audioRef.current) return;
      audioRef.current.currentTime = 0;
      audioRef.current.muted = mutedRef.current;
      await audioRef.current.play();
      startedRef.current = true;
      setNeedsTap(false);
      scheduleTreasure();
    };

    startSound().catch(() => {
      setNeedsTap(true);
    });

    // Cover opens, brief hold, then enter Pass It.
    const timer = window.setTimeout(finish, 3200);
    return () => {
      window.clearTimeout(timer);
      if (treasureTimerRef.current) window.clearTimeout(treasureTimerRef.current);
      audio.pause();
      audio.src = "";
      audioRef.current = null;
      try { treasureCtxRef.current?.close(); } catch {}
      treasureCtxRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function enableSound() {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      audio.muted = mutedRef.current;
      if (!startedRef.current) {
        audio.currentTime = 0;
        await audio.play();
        startedRef.current = true;
        // If user taps late, play treasure shortly after.
        if (!mutedRef.current) {
          if (treasureTimerRef.current) window.clearTimeout(treasureTimerRef.current);
          treasureTimerRef.current = window.setTimeout(() => {
            if (mutedRef.current) return;
            try { treasureCtxRef.current?.close().catch(() => {}); } catch {}
            treasureCtxRef.current = playTreasureDiscovery(0.75);
          }, 400);
        }
      } else if (audio.paused) {
        await audio.play();
      }
      setNeedsTap(false);
    } catch {
      // keep hint visible
    }
  }

  function finish() {
    if (doneRef.current) return;
    doneRef.current = true;
    setClosing(true);
    window.setTimeout(onDone, 450);
  }

  async function handleSkip() {
    const audio = audioRef.current;
    if (audio) {
      try { audio.pause(); } catch {}
    }
    try { treasureCtxRef.current?.close(); } catch {}
    if (treasureTimerRef.current) window.clearTimeout(treasureTimerRef.current);
    finish();
  }

  async function toggleMute() {
    const next = !muted;
    setMuted(next);
    mutedRef.current = next;
    const audio = audioRef.current;
    if (audio) audio.muted = next;
    if (next) {
      try { treasureCtxRef.current?.close(); } catch {}
      treasureCtxRef.current = null;
      if (treasureTimerRef.current) window.clearTimeout(treasureTimerRef.current);
    } else {
      try {
        if (audio && !startedRef.current) {
          audio.currentTime = 0;
          await audio.play();
          startedRef.current = true;
          if (treasureTimerRef.current) window.clearTimeout(treasureTimerRef.current);
          treasureTimerRef.current = window.setTimeout(() => {
            if (mutedRef.current) return;
            try { treasureCtxRef.current?.close().catch(() => {}); } catch {}
            treasureCtxRef.current = playTreasureDiscovery(0.75);
          }, 400);
        } else if (audio && audio.paused) {
          await audio.play();
        }
        setNeedsTap(false);
      } catch {
        setNeedsTap(true);
      }
    }
  }

  const onStageInteract = async () => {
    if (needsTap && !muted) await enableSound();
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
