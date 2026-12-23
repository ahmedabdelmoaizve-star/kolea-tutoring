"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";

export function BuildItLearn() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [data,setData]=useState<any>(null);
  const [current,setCurrent]=useState<any>(null);
  const [posts,setPosts]=useState<any[]>([]);
  const [postBody,setPostBody]=useState("");
  const [msg,setMsg]=useState<string|null>(null);

  async function load(){
    if(!id) return;
    const r=await fetch(`/api/buildit/courses/${id}`).then(r=>r.json()).catch(()=>null);
    setData(r);
    const first = r?.course?.modules?.flatMap((m:any)=>m.lessons||[]).find((l:any)=>!l.locked);
    setCurrent((prev:any)=> prev ? prev : first || null);
    if(r?.enrolled || r?.isOwner){
      const p=await fetch(`/api/buildit/courses/${id}/posts`).then(r=>r.json()).catch(()=>({posts:[]}));
      setPosts(p.posts||[]);
    }
  }
  useEffect(()=>{ load(); },[id]);

  async function toggleComplete(lessonId:string){
    const r=await fetch(`/api/buildit/courses/${id}/progress`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({lessonId})});
    if(r.ok) load(); else { const d=await r.json().catch(()=>({})); setMsg(d.error||"ERROR"); }
  }

  async function publishPost(e:any){
    e.preventDefault(); if(!postBody.trim()) return;
    const r=await fetch(`/api/buildit/courses/${id}/posts`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({body:postBody})});
    if(r.ok){ setPostBody(""); load(); }
  }

  if(!data) return <div className="min-h-screen page-bg"><SiteHeader /><div className="container-shell py-10">...</div></div>;
  const c=data.course; if(!c) return <div className="min-h-screen page-bg"><SiteHeader /><div className="container-shell py-10">Not found.</div></div>;
  const lessons=(c.modules||[]).flatMap((m:any)=> (m.lessons||[]).map((l:any)=>({...l,moduleTitle:m.title})));
  const done = new Set(data.completedLessonIds||[]);
  const pct = lessons.length ? Math.round((lessons.filter((l:any)=>done.has(l.id)).length/lessons.length)*100) : 0;
  const canAccess = data.enrolled || data.isOwner;

  return (
    <div className="min-h-screen page-bg">
      <SiteHeader />
      <main className="container-shell py-8">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <Link href={`/buildit/courses/${id}`} className="auth-back">← {c.title}</Link>
            <h1 className="text-2xl font-extrabold text-[#163f31] mt-2" style={{fontFamily:"var(--font-display)"}}>Learning</h1>
          </div>
          <div className="text-sm text-[#5f726c]">Progress: <b className="text-[#1f5f4a]">{pct}%</b></div>
        </div>
        {msg && <div className="alert alert-error mb-4">{msg}</div>}
        {!canAccess && <div className="card p-6 mb-6">You need an active enrollment to access this course. <Link href={`/buildit/courses/${id}`} className="text-[#1f5f4a] font-semibold">Go to course</Link></div>}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="card p-6">
              {current ? (
                <>
                  <p className="text-xs text-[#6a7d76]">{current.moduleTitle}</p>
                  <h2 className="text-xl font-bold text-[#1f3e34] mt-1">{current.title}</h2>
                  {current.videoUrl && <div className="mt-4 aspect-video rounded-xl overflow-hidden bg-black"><iframe src={current.videoUrl} className="w-full h-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /></div>}
                  {current.content && <div className="mt-4 text-[#4e655d] whitespace-pre-wrap leading-7">{current.content}</div>}
                  {!current.locked && canAccess && <button className="btn btn-primary mt-5" onClick={()=>toggleComplete(current.id)}>{done.has(current.id) ? "Completed ✓" : "Mark as completed"}</button>}
                  {current.locked && <p className="mt-5 text-sm text-[#8a6a1f]">This lesson is locked. Enroll to access.</p>}
                </>
              ) : <p className="text-[#6a7d76]">Select a lesson.</p>}
            </div>

            {canAccess && (
              <div className="card p-6">
                <h3 className="font-bold text-[#1f3e34] mb-4">Course community</h3>
                <form onSubmit={publishPost} className="mb-4">
                  <textarea className="input min-h-[90px]" value={postBody} onChange={e=>setPostBody(e.target.value)} placeholder="Ask a question or share something..." />
                  <button className="btn btn-primary mt-3">Post</button>
                </form>
                <div className="space-y-3">
                  {posts.map((p:any)=>(
                    <div key={p.id} className="border border-[#e3ece8] rounded-xl p-4">
                      <p className="text-sm font-semibold text-[#1f3e34]">{p.author?.creatorProfile?.displayName || p.author?.studentProfile?.firstName || p.author?.teacherProfile?.firstName || "User"}</p>
                      <p className="text-sm text-[#4e655d] mt-1 whitespace-pre-wrap">{p.body}</p>
                      {p.comments?.length>0 && <div className="mt-3 pl-3 border-l-2 border-[#dcebe4] space-y-2">{p.comments.map((cm:any)=><p key={cm.id} className="text-xs text-[#5f726c]"><b>{cm.author?.creatorProfile?.displayName || cm.author?.studentProfile?.firstName || cm.author?.teacherProfile?.firstName || "User"}:</b> {cm.body}</p>)}</div>}
                    </div>
                  ))}
                  {posts.length===0 && <p className="text-sm text-[#6a7d76]">No posts yet.</p>}
                </div>
              </div>
            )}
          </div>

          <aside className="card p-5 h-fit">
            <h3 className="font-bold text-[#1f3e34] mb-3">Lessons</h3>
            <div className="space-y-2">
              {lessons.map((l:any)=>(
                <button key={l.id} onClick={()=>!l.locked && setCurrent(l)} className={`w-full text-left px-3 py-2 rounded-lg text-sm border ${current?.id===l.id ? 'border-[#52b887] bg-[#eff9f4]' : 'border-[#e3ece8] bg-white'} ${l.locked ? 'opacity-60' : ''}`}>
                  <div className="flex items-center justify-between gap-2"><span>{l.locked ? "🔒 " : ""}{l.title}</span><span>{done.has(l.id) ? "✓" : ""}</span></div>
                </button>
              ))}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
