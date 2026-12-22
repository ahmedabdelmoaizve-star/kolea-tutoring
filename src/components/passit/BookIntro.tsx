"use client";

import { useEffect, useRef, useState } from "react";

type Props = { onDone: () => void };

export function BookIntro({ onDone }: Props) {
  const [muted, setMuted] = useState(false);
  const [closing, setClosing] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const doneRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      onDone();
      return;
    }

    const audio = new Audio("/sounds/book-open.wav");
    audio.preload = "auto";
    audio.volume = 0.85;
    audioRef.current = audio;

    const startSound = async () => {
      if (startedRef.current || !audioRef.current) return;
      audioRef.current.currentTime = 0;
      audioRef.current.muted = muted;
      await audioRef.current.play();
      startedRef.current = true;
      setNeedsTap(false);
    };

    startSound().catch(() => {
      setNeedsTap(true);
    });

    // Cover opens, brief hold, then enter Pass It.
    const timer = window.setTimeout(finish, 2600);
    return () => {
      window.clearTimeout(timer);
      audio.pause();
      audio.src = "";
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function enableSound() {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      audio.muted = muted;
      if (!startedRef.current) {
        audio.currentTime = 0;
        await audio.play();
        startedRef.current = true;
      } else {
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
    finish();
  }

  async function toggleMute() {
    const next = !muted;
    setMuted(next);
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = next;
    if (!next) {
      try {
        if (!startedRef.current) {
          audio.currentTime = 0;
          await audio.play();
          startedRef.current = true;
        } else if (audio.paused) {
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
