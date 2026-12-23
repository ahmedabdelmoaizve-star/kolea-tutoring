"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";

export function BuildItCourse() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() { if (!id) return; const r = await fetch(`/api/buildit/courses/${id}`).then(r=>r.json()).catch(()=>null); setData(r); }
  useEffect(()=>{ load(); }, [id]);

  async function enroll() {
    if (!id) return; setBusy(true); setMsg(null);
    const r = await fetch(`/api/buildit/courses/${id}/enroll`, { method:"POST" });
    const d = await r.json().catch(()=>({}));
    setBusy(false);
    if(!r.ok) { setMsg(d.error || "ERROR"); return; }
    if(d.manualPayment) setMsg("Enrollment created. Manual payment confirmation is required before access is activated.");
    await load();
    if(d.enrollment?.status === "ACTIVE") router.push(`/buildit/courses/${id}/learn`);
  }

  if(!data) return <div className="min-h-screen page-bg"><SiteHeader /><div className="container-shell py-10">...</div></div>;
  const c = data.course;
  if(!c) return <div className="min-h-screen page-bg"><SiteHeader /><div className="container-shell py-10">Not found.</div></div>;
  return (
    <div className="min-h-screen page-bg">
      <SiteHeader />
      <main className="container-shell py-10">
        <Link href="/buildit" className="auth-back">← Back to Build It</Link>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-4">
          <div className="lg:col-span-2 space-y-6">
            <div className="card overflow-hidden">
              <div className="h-64 bg-gradient-to-br from-[#dff3e9] to-[#b9ddcb] grid place-items-center text-[#1f5f4a] text-5xl font-bold">
                {c.thumbnailUrl ? <img src={c.thumbnailUrl} alt={c.title} className="w-full h-full object-cover" /> : c.title.slice(0,1)}
              </div>
              <div className="p-6">
                <p className="text-xs font-bold uppercase tracking-wide text-[#2e8b63]">{c.category} • {c.level}</p>
                <h1 className="text-3xl font-extrabold text-[#163f31] mt-2" style={{fontFamily:"var(--font-display)"}}>{c.title}</h1>
                <p className="text-[#5f726c] mt-4 whitespace-pre-wrap">{c.description}</p>
                <p className="text-sm text-[#6a7d76] mt-4">By {c.creator?.displayName}</p>
              </div>
            </div>
            <div className="card p-6">
              <h2 className="font-bold text-[#1f3e34] text-lg mb-4">Course content</h2>
              <div className="space-y-4">
                {(c.modules||[]).map((m:any)=>(
                  <div key={m.id} className="border border-[#dbe7e2] rounded-xl p-4">
                    <p className="font-semibold text-[#1f3e34]">{m.title}</p>
                    <div className="mt-2 space-y-2">
                      {(m.lessons||[]).map((l:any)=>(
                        <div key={l.id} className="flex items-center justify-between text-sm text-[#5f726c]">
                          <span>{l.locked ? "🔒 " : ""}{l.title}{l.isPreview ? " (Preview)" : ""}</span>
                          <span>{l.durationMin ? `${l.durationMin} min` : ""}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                {(!c.modules || c.modules.length===0) && <p className="text-sm text-[#6a7d76]">No modules yet.</p>}
              </div>
            </div>
          </div>
          <aside className="card p-6 h-fit">
            <p className="text-sm text-[#6a7d76]">Price</p>
            <p className="text-3xl font-extrabold text-[#1f5f4a] mt-1">{c.isFree ? "Free" : `${c.priceDa} DZD`}</p>
            <p className="text-xs text-[#7a8a85] mt-2">{c._count?.enrollments || 0} students • {c._count?.reviews || 0} reviews</p>
            {msg && <div className="alert alert-error mt-4 text-sm">{msg}</div>}
            {data.enrolled ? (
              <Link href={`/buildit/courses/${id}/learn`} className="btn btn-primary w-full mt-5">Continue learning</Link>
            ) : data.isOwner ? (
              <Link href="/buildit/studio" className="btn btn-outline w-full mt-5">Manage in Studio</Link>
            ) : (
              <button className="btn btn-primary w-full mt-5" disabled={busy} onClick={enroll}>{busy ? "..." : c.isFree ? "Enroll for free" : "Enroll / Buy"}</button>
            )}
            {!c.isFree && <p className="text-[11px] text-[#7a8a85] mt-4 leading-5">Manual payment workflow: after enrollment, payment must be confirmed before access is activated. Commission is recorded on completed transactions.</p>}
          </aside>
        </div>
      </main>
    </div>
  );
}
