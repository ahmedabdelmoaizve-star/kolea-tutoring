"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { useI18n } from "@/lib/i18n";

const SEEN_KEY = "buildit_intro_seen";

function Intro({ onDone }: { onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => { setLeaving(true); window.setTimeout(onDone, 700); }, 4200);
    return () => window.clearTimeout(t);
  }, [onDone]);
  return (
    <div className={`buildit-intro ${leaving ? "is-leaving" : ""}`}>
      <div className="buildit-intro-bg">
        <div className="buildit-spark" />
        <div className="buildit-orbit buildit-orbit-a" />
        <div className="buildit-orbit buildit-orbit-b" />
        <div className="buildit-node n1">{"</>"}</div>
        <div className="buildit-node n2">{"✎"}</div>
        <div className="buildit-node n3">{"▶"}</div>
        <div className="buildit-node n4">{"◈"}</div>
        <div className="buildit-node n5">{"A+"}</div>
        <div className="buildit-node n6">{"💡"}</div>
        <svg className="buildit-lines" viewBox="0 0 600 600" aria-hidden="true">
          <defs><linearGradient id="bgline" x1="0" x2="1"><stop offset="0%" stopColor="#7ff0bf" stopOpacity="0"/><stop offset="50%" stopColor="#7ff0bf" stopOpacity=".8"/><stop offset="100%" stopColor="#7ff0bf" stopOpacity="0"/></linearGradient></defs>
          <line x1="300" y1="300" x2="120" y2="160" stroke="url(#bgline)" /><line x1="300" y1="300" x2="480" y2="150" stroke="url(#bgline)" />
          <line x1="300" y1="300" x2="520" y2="340" stroke="url(#bgline)" /><line x1="300" y1="300" x2="430" y2="470" stroke="url(#bgline)" />
          <line x1="300" y1="300" x2="150" y2="450" stroke="url(#bgline)" /><line x1="300" y1="300" x2="90" y2="340" stroke="url(#bgline)" />
          <line x1="120" y1="160" x2="480" y2="150" stroke="url(#bgline)" /><line x1="480" y1="150" x2="520" y2="340" stroke="url(#bgline)" />
          <line x1="150" y1="450" x2="430" y2="470" stroke="url(#bgline)" /><line x1="90" y1="340" x2="150" y2="450" stroke="url(#bgline)" />
        </svg>
      </div>
      <div className="buildit-intro-center">
        <p className="buildit-intro-kicker">EduPlus</p>
        <h1 className="buildit-intro-title">Build It</h1>
        <p className="buildit-intro-tag">Turn Your Skills Into Something Bigger.</p>
      </div>
      <button className="brand-intro-skip" onClick={()=>{ setLeaving(true); window.setTimeout(onDone, 500); }}>Skip</button>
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
    const seen = typeof window !== "undefined" && localStorage.getItem(SEEN_KEY) === "1";
    setShowIntro(!seen);
    setReady(true);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (level) params.set("level", level);
    fetch(`/api/buildit/courses?${params.toString()}`).then(r=>r.json()).then(d=>setCourses(d.courses||[])).catch(()=>{});
  }, [q, category, level]);

  function finishIntro() {
    try { localStorage.setItem(SEEN_KEY, "1"); } catch {}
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
