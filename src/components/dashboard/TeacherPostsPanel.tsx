"use client";
import { useEffect, useState } from "react";
import { CreatePostModal } from "@/components/posts/CreatePostModal";

export function TeacherPostsPanel() {
  const [posts, setPosts] = useState<any[]>([]);
  const [msg, setMsg] = useState<string|null>(null);
  const [open, setOpen] = useState(false);

  async function load() {
    const me = await fetch('/api/auth/me').then(r=>r.json()).catch(()=>null);
    const tid = me?.user?.teacherProfile?.id || null;
    if(!tid) return;
    const r = await fetch(`/api/posts?teacherId=${tid}`).then(r=>r.json()).catch(()=>({posts:[]}));
    setPosts(r.posts||[]);
  }
  useEffect(()=>{ load(); },[]);

  async function remove(id:string){ if(!confirm('Delete post?')) return; await fetch(`/api/posts/${id}`,{method:'DELETE'}); load(); }
  async function pin(p:any){ await fetch(`/api/posts/${p.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({isPinned:!p.isPinned})}); load(); }

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h2 className="font-bold text-[#1f3e34] text-lg mb-1">My Posts</h2>
            <p className="text-sm text-[#6a7d76]">Share announcements, questions, tips, photos, videos, or a scheduled live lesson.</p>
          </div>
          <button type="button" className="btn btn-primary flex items-center gap-2" onClick={()=>{ setMsg(null); setOpen(true); }}>
            <span className="text-lg leading-none">+</span> Create Post
          </button>
        </div>
        {msg && <div className="alert alert-success mt-4">{msg}</div>}
      </div>

      <CreatePostModal open={open} onClose={()=>setOpen(false)} onCreated={()=>{ setMsg('Post published.'); load(); }} />

      <div className="space-y-4">
        {posts.map((p:any)=>(
          <div key={p.id} className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2"><span className="text-xs font-bold uppercase text-[#2e8b63]">{p.type}</span>{p.isPinned && <span className="text-xs text-[#8a6a1f]">Pinned</span>}</div>
                {p.title && <h3 className="font-bold text-[#1f3e34] mt-1">{p.title}</h3>}
                <p className="text-sm text-[#5f726c] mt-2 whitespace-pre-wrap">{p.content}</p>
                {p.media?.length > 0 && <div className="mt-3 grid grid-cols-2 gap-2">{p.media.slice(0,4).map((m:any)=>(m.kind==='VIDEO'?<video key={m.id} src={m.url} controls className="w-full h-36 object-cover rounded-lg bg-black" />:<img key={m.id} src={m.url} alt={m.fileName||''} className="w-full h-36 object-cover rounded-lg" />))}</div>}
                {p.liveLesson && <div className="mt-3 p-3 rounded-xl bg-[#f3f9f6] border border-[#dbe7e2] text-sm"><b>Live lesson:</b> {p.liveLesson.title} • {new Date(p.liveLesson.scheduledAt).toLocaleString()} • {p.liveLesson.priceDa} DZD</div>}
                <p className="text-xs text-[#7a8a85] mt-3">{p._count?.reactions||0} likes • {p._count?.comments||0} comments</p>
              </div>
              <div className="flex gap-2">
                <button className="btn btn-outline !py-2 !px-3 text-sm" onClick={()=>pin(p)}>{p.isPinned?"Unpin":"Pin"}</button>
                <button className="btn btn-outline !py-2 !px-3 text-sm" onClick={()=>remove(p.id)}>Delete</button>
              </div>
            </div>
          </div>
        ))}
        {posts.length===0 && <div className="card p-6 text-sm text-[#6a7d76]">No posts yet. Use the + button to create one.</div>}
      </div>
    </div>
  );
}
