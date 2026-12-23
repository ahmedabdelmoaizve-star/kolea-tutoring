"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

function nameOf(user:any){
  if(user?.teacherProfile) return user.teacherProfile.firstName + " " + user.teacherProfile.lastName;
  if(user?.studentProfile) return user.studentProfile.firstName + " " + user.studentProfile.lastName;
  return "User";
}

export function FeedPage({ teacherId }: { teacherId?: string }) {
  const [posts, setPosts] = useState<any[]>([]);
  const [me, setMe] = useState<any>(null);
  const [comment, setComment] = useState<Record<string,string>>({});
  const [msg, setMsg] = useState<string|null>(null);

  async function load(){
    const [p, m] = await Promise.all([
      fetch(`/api/posts${teacherId ? `?teacherId=${teacherId}` : ""}`).then(r=>r.json()).catch(()=>({posts:[]})),
      fetch('/api/auth/me').then(r=>r.json()).catch(()=>null),
    ]);
    setPosts(p.posts||[]);
    setMe(m?.user || null);
  }
  useEffect(()=>{ load(); },[teacherId]);

  async function like(id:string){ await fetch(`/api/posts/${id}/react`,{method:'POST'}); load(); }
  async function sendComment(postId:string){
    const body = (comment[postId]||"").trim(); if(!body) return;
    const r = await fetch(`/api/posts/${postId}/comments`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({body})});
    if(r.ok){ setComment(c=>({...c,[postId]:""})); load(); } else { const d=await r.json().catch(()=>({})); setMsg(d.error||'ERROR'); }
  }
  async function delComment(postId:string, commentId:string){ await fetch(`/api/posts/${postId}/comments/${commentId}`,{method:'DELETE'}); load(); }
  async function bookLesson(lessonId:string){
    const r = await fetch(`/api/live-lessons/${lessonId}/book`,{method:'POST'});
    const d = await r.json().catch(()=>({}));
    if(!r.ok) setMsg(d.error||'ERROR'); else setMsg('Booking created. Payment confirmation is required.');
  }

  return (
    <div className="space-y-4">
      {msg && <div className="alert alert-success">{msg}</div>}
      {posts.map((p:any)=>{
        const liked = p.reactions?.some((r:any)=>r.userId === me?.id);
        return (
          <article key={p.id} className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[#e7f2ec] text-[#1f5f4a] grid place-items-center font-bold">{p.teacher?.firstName?.[0]}{p.teacher?.lastName?.[0]}</div>
                <div>
                  <Link href={`/teachers/${p.teacher?.id}`} className="font-semibold text-[#1f3e34] hover:underline">{p.teacher?.firstName} {p.teacher?.lastName}</Link>
                  <p className="text-xs text-[#6a7d76]">{new Date(p.createdAt).toLocaleString()} • {p.type}</p>
                </div>
              </div>
              {p.isPinned && <span className="text-xs font-semibold text-[#8a6a1f]">Pinned</span>}
            </div>
            {p.title && <h3 className="font-bold text-[#1f3e34] mt-4">{p.title}</h3>}
            {p.content && <p className="text-sm text-[#4e655d] mt-2 whitespace-pre-wrap leading-7">{p.content}</p>}
            {Array.isArray(p.media) && p.media.length > 0 && (
              <div className={`mt-4 grid gap-2 ${p.media.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                {p.media.map((m:any) => (
                  m.kind === 'VIDEO' ? (
                    <video key={m.id} src={m.url} controls playsInline preload="metadata" className="w-full rounded-xl bg-black max-h-[420px]" />
                  ) : (
                    <img key={m.id} src={m.url} alt={m.fileName || 'Post media'} className="w-full rounded-xl object-cover max-h-[420px] border border-[#e3ece8]" loading="lazy" />
                  )
                ))}
              </div>
            )}

            {p.liveLesson && (
              <div className="mt-4 border border-[#dbe7e2] rounded-xl p-4 bg-[#f7fbf9]">
                <p className="text-xs font-bold uppercase tracking-wide text-[#2e8b63]">Scheduled Live Lesson</p>
                <p className="font-semibold text-[#1f3e34] mt-1">{p.liveLesson.title}</p>
                <p className="text-sm text-[#5f726c] mt-1">{p.liveLesson.description}</p>
                <p className="text-xs text-[#6a7d76] mt-2">{new Date(p.liveLesson.scheduledAt).toLocaleString()} • {p.liveLesson.durationMinutes} min • {p.liveLesson.priceDa} DZD</p>
                {me?.role === 'STUDENT' && p.liveLesson.status === 'PUBLISHED' && (
                  <button className="btn btn-primary !py-2 !px-3 text-sm mt-3" onClick={()=>bookLesson(p.liveLesson.id)}>Book This Lesson</button>
                )}
              </div>
            )}

            <div className="flex items-center gap-3 mt-4">
              <button className="btn btn-outline !py-2 !px-3 text-sm" onClick={()=>like(p.id)}>{liked?"Liked":"Like"} ({p._count?.reactions||0})</button>
              <span className="text-sm text-[#6a7d76]">{p._count?.comments||0} comments</span>
            </div>

            <div className="mt-4 space-y-2">
              {(p.comments||[]).map((c:any)=>(
                <div key={c.id} className="rounded-xl bg-[#f7faf9] border border-[#e7eeeb] px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#1f3e34]">{nameOf(c.author)} {c.parentId ? <span className="text-[#7a8a85] font-normal">· reply</span> : null}</p>
                    {me?.id === c.author?.id && <button className="text-xs text-[#8a5a5a]" onClick={()=>delComment(p.id,c.id)}>Delete</button>}
                  </div>
                  <p className="text-sm text-[#5f726c] mt-1 whitespace-pre-wrap">{c.body}</p>
                </div>
              ))}
            </div>

            {me ? (
              <div className="mt-3 flex gap-2">
                <input className="input" placeholder="Write a comment..." value={comment[p.id]||""} onChange={e=>setComment({...comment,[p.id]:e.target.value})} />
                <button className="btn btn-primary !py-2 !px-3 text-sm" onClick={()=>sendComment(p.id)}>Send</button>
              </div>
            ) : (
              <p className="text-xs text-[#7a8a85] mt-3">Sign in to comment.</p>
            )}
          </article>
        );
      })}
      {posts.length===0 && <div className="card p-8 text-center text-[#6a7d76]">No posts yet.</div>}
    </div>
  );
}
