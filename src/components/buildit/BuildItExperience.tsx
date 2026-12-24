"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { useI18n } from "@/lib/i18n";

const SEEN_KEY = "buildit_intro_seen_session";

function playBuildSound() {
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.5, now + 0.08);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
    master.connect(ctx.destination);

    // deep whoosh
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.7);
    osc.frequency.exponentialRampToValueAtTime(180, now + 2.2);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.25, now + 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
    osc.connect(g); g.connect(master);
    osc.start(now); osc.stop(now + 2.3);

    // sparkle chimes
    [520, 784, 1046, 1568].forEach((freq, i) => {
      const o = ctx.createOscillator();
      const gg = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(freq, now + 0.9 + i * 0.12);
      gg.gain.setValueAtTime(0.0001, now + 0.9 + i * 0.12);
      gg.gain.exponentialRampToValueAtTime(0.12, now + 0.95 + i * 0.12);
      gg.gain.exponentialRampToValueAtTime(0.0001, now + 1.8 + i * 0.12);
      o.connect(gg); gg.connect(master);
      o.start(now + 0.9 + i * 0.12); o.stop(now + 1.9 + i * 0.12);
    });

    // soft noise shimmer
    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) output[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const ng = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(600, now + 2.2);
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.exponentialRampToValueAtTime(0.05, now + 0.3);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    noise.connect(filter); filter.connect(ng); ng.connect(master);
    noise.start(now); noise.stop(now + 2.5);

    window.setTimeout(() => { try { ctx.close(); } catch {} }, 3200);
  } catch {}
}

function Intro({ onDone }: { onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(false);
  const doneRef = useRef(false);
  const audioTried = useRef(false);

  function finish() {
    if (doneRef.current) return;
    doneRef.current = true;
    setLeaving(true);
    window.setTimeout(onDone, 900);
  }

  useEffect(() => {
    setStarted(true);
    const t = window.setTimeout(finish, 6200);
    return () => window.clearTimeout(t);
  }, []);

  function handleEnter() {
    if (!audioTried.current && !muted) {
      audioTried.current = true;
      playBuildSound();
    }
  }

  return (
    <div className={`buildit-intro ${leaving ? "is-leaving" : ""} ${started ? "is-started" : ""}`} onPointerDown={handleEnter} onClick={handleEnter}>
      <div className="buildit-intro-bg" aria-hidden="true">
        <div className="buildit-stars" />
        <div className="buildit-spark-core" />
        <div className="buildit-spark-ring r1" />
        <div className="buildit-spark-ring r2" />
        <div className="buildit-spark-ring r3" />

        <div className="buildit-scene3d">
          <div className="buildit-network">
            <svg className="buildit-lines" viewBox="0 0 800 800">
              <defs>
                <linearGradient id="bline" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#7ff0bf" stopOpacity="0" />
                  <stop offset="50%" stopColor="#7ff0bf" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#7ff0bf" stopOpacity="0" />
                </linearGradient>
              </defs>
              <g className="buildit-lines-g">
                <line x1="400" y1="400" x2="170" y2="190" stroke="url(#bline)" />
                <line x1="400" y1="400" x2="620" y2="180" stroke="url(#bline)" />
                <line x1="400" y1="400" x2="690" y2="430" stroke="url(#bline)" />
                <line x1="400" y1="400" x2="560" y2="640" stroke="url(#bline)" />
                <line x1="400" y1="400" x2="220" y2="630" stroke="url(#bline)" />
                <line x1="400" y1="400" x2="110" y2="430" stroke="url(#bline)" />
                <line x1="170" y1="190" x2="620" y2="180" stroke="url(#bline)" />
                <line x1="620" y1="180" x2="690" y2="430" stroke="url(#bline)" />
                <line x1="690" y1="430" x2="560" y2="640" stroke="url(#bline)" />
                <line x1="560" y1="640" x2="220" y2="630" stroke="url(#bline)" />
                <line x1="220" y1="630" x2="110" y2="430" stroke="url(#bline)" />
                <line x1="110" y1="430" x2="170" y2="190" stroke="url(#bline)" />
              </g>
            </svg>

            <div className="buildit-float-node n1">
              <div className="buildit-node-card">
                <div className="buildit-node-icon">&lt;/&gt;</div>
                <div className="buildit-node-label">Programming</div>
              </div>
            </div>
            <div className="buildit-float-node n2">
              <div className="buildit-node-card">
                <div className="buildit-node-icon">✎</div>
                <div className="buildit-node-label">Design</div>
              </div>
            </div>
            <div className="buildit-float-node n3">
              <div className="buildit-node-card">
                <div className="buildit-node-icon">▶</div>
                <div className="buildit-node-label">Video</div>
              </div>
            </div>
            <div className="buildit-float-node n4">
              <div className="buildit-node-card">
                <div className="buildit-node-icon">◈</div>
                <div className="buildit-node-label">Business</div>
              </div>
            </div>
            <div className="buildit-float-node n5">
              <div className="buildit-node-card">
                <div className="buildit-node-icon">Aあ</div>
                <div className="buildit-node-label">Languages</div>
              </div>
            </div>
            <div className="buildit-float-node n6">
              <div className="buildit-node-card">
                <div className="buildit-node-icon">💡</div>
                <div className="buildit-node-label">Creativity</div>
              </div>
            </div>

            <div className="buildit-center-orb">
              <div className="buildit-center-orb-inner" />
            </div>
          </div>
        </div>

        <div className="buildit-particles" aria-hidden="true">
          {Array.from({ length: 18 }).map((_, i) => <span key={i} className={`bp bp${i + 1}`} />)}
        </div>
      </div>

      <div className="buildit-intro-center">
        <p className="buildit-intro-kicker">EduPlus</p>
        <h1 className="buildit-intro-title">Build It</h1>
        <p className="buildit-intro-tag">Turn Your Skills Into Something Bigger.</p>
        <p className="buildit-intro-sub">Learn a skill. Build something. Share your knowledge. Earn from it.</p>
      </div>

      <div className="buildit-intro-actions">
        <button className="buildit-sound-btn" onClick={(e) => { e.stopPropagation(); const next = !muted; setMuted(next); if(!next) { audioTried.current = false; } }}>
          {muted ? "Sound off" : "Sound"}
        </button>
        <button className="brand-intro-skip" onClick={(e) => { e.stopPropagation(); finish(); }}>Skip</button>
      </div>
    </div>
  );
}

export function BuildItExperience() {
  const { t } = useI18n();
  const [showIntro, setShowIntro] = useState(false);
  const [ready, setReady] = useState(false);
  const [courses, setCourses] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("");

  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setShowIntro(true);
    setReady(true);
    if (reduce) {
      const t = window.setTimeout(() => setShowIntro(false), 1200);
      return () => window.clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (level) params.set("level", level);
    fetch(`/api/buildit/courses?${params.toString()}`).then(r=>r.json()).then(d=>setCourses(d.courses||[])).catch(()=>{});
  }, [q, category, level]);

  function finishIntro() {
    try { sessionStorage.setItem(SEEN_KEY, "1"); } catch {}
    setShowIntro(false);
  }

  if (!ready) return null;

  const categories = Array.from(new Set(courses.map(c=>c.category).filter(Boolean)));
  return (
    <div className="buildit-page page-bg min-h-screen">
      {showIntro && <Intro onDone={finishIntro} />}
      <SiteHeader />
      <main className="container-shell py-10">
        <section className="buildit-hero card p-8 md:p-12 mb-8 overflow-hidden relative">
          <div className="buildit-hero-glow" />
          <p className="passit-eyebrow"><span className="passit-eyebrow-dot" />Build It</p>
          <h1 className="text-4xl md:text-6xl font-extrabold text-[#163f31] mt-4 leading-tight" style={{fontFamily:"var(--font-display)"}}>Learn Anything.<br/>Build Everything.</h1>
          <p className="text-[#5f726c] mt-4 max-w-2xl text-lg">Discover practical courses, learn from people with real skills, and turn your knowledge into something valuable.</p>
          <div className="flex flex-wrap gap-3 mt-6">
            <a href="#courses" className="btn btn-primary">Explore Courses</a>
            <Link href="/buildit/studio" className="btn btn-outline">Become a Creator</Link>
          </div>
        </section>

        <section id="courses" className="card p-6 mb-6">
          <div className="flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[220px]"><label className="label">Search</label><input className="input" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search courses..." /></div>
            <div><label className="label">Category</label><input className="input" value={category} onChange={e=>setCategory(e.target.value)} placeholder="All categories" /></div>
            <div><label className="label">Level</label>
              <select className="input" value={level} onChange={e=>setLevel(e.target.value)}>
                <option value="">All</option><option value="BEGINNER">Beginner</option><option value="INTERMEDIATE">Intermediate</option><option value="ADVANCED">Advanced</option>
              </select>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((c:any)=> (
            <Link key={c.id} href={`/buildit/courses/${c.id}`} className="card overflow-hidden hover:shadow-md transition block">
              <div className="h-44 bg-gradient-to-br from-[#dff3e9] to-[#b9ddcb] grid place-items-center text-[#1f5f4a] font-bold text-2xl">
                {c.thumbnailUrl ? <img src={c.thumbnailUrl} alt={c.title} className="w-full h-full object-cover" /> : <span>{c.title.slice(0,1)}</span>}
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-[#2e8b63]">{c.category}</span>
                  <span className="text-[11px] text-[#6a7d76]">{c.level}</span>
                </div>
                <h3 className="font-bold text-[#1f3e34] text-lg">{c.title}</h3>
                <p className="text-sm text-[#6a7d76] mt-2 line-clamp-2">{c.description}</p>
                <div className="flex items-center justify-between mt-4 text-sm">
                  <span className="text-[#5f726c]">{c.creator?.displayName || "Creator"}</span>
                  <span className="font-bold text-[#1f5f4a]">{c.isFree ? "Free" : `${c.priceDa} DZD`}</span>
                </div>
                <div className="text-xs text-[#7a8a85] mt-2">★ {c.ratingAvg || 0} • {c._count?.enrollments || 0} students</div>
              </div>
            </Link>
          ))}
          {courses.length===0 && (
            <div className="card p-10 text-center text-[#6a7d76] md:col-span-2 lg:col-span-3">
              No courses yet. Be the first creator.
              <div className="mt-4"><Link href="/buildit/studio" className="btn btn-primary">Become a Creator</Link></div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
