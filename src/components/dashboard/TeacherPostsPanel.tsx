"use client";
import { useEffect, useState } from "react";

const empty = { title:"", content:"", type:"POST", isPinned:false, createLesson:false, lesson:{ title:"", description:"", scheduledAt:"", durationMinutes:60, priceDa:0, maxSeats:"", meetLink:"", bookingDeadline:"", publishLesson:true } };

export function TeacherPostsPanel() {
  const [posts, setPosts] = useState<any[]>([]);
  const [form, setForm] = useState<any>(empty);
  const [msg, setMsg] = useState<string|null>(null);
  const [busy, setBusy] = useState(false);
  const [meTeacherId, setMeTeacherId] = useState<string | null>(null);

  async function load() {
    const me = await fetch('/api/auth/me').then(r=>r.json()).catch(()=>null);
    const tid = me?.user?.teacherProfile?.id || null;
    setMeTeacherId(tid);
    if(!tid) return;
    const r = await fetch(`/api/posts?teacherId=${tid}`).then(r=>r.json()).catch(()=>({posts:[]}));
    setPosts(r.posts||[]);
  }
  useEffect(()=>{ load(); },[]);

  async function create(e:any){
    e.preventDefault(); setBusy(true); setMsg(null);
    const payload:any = { ...form };
    if(form.createLesson){
      payload.type = "LESSON";
      payload.lesson = { ...form.lesson, priceDa:Number(form.lesson.priceDa||0), durationMinutes:Number(form.lesson.durationMinutes||60), maxSeats: form.lesson.maxSeats?Number(form.lesson.maxSeats):null };
      if(!payload.title) payload.title = form.lesson.title;
    } else {
      delete payload.lesson;
    }
    const r = await fetch('/api/posts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    const d = await r.json().catch(()=>({}));
    setBusy(false);
    if(!r.ok){ setMsg(d.error||'ERROR'); return; }
    setForm(empty); setMsg('Post published.'); load();
  }

  async function remove(id:string){ if(!confirm('Delete post?')) return; await fetch(`/api/posts/${id}`,{method:'DELETE'}); load(); }
  async function pin(p:any){ await fetch(`/api/posts/${p.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({isPinned:!p.isPinned})}); load(); }

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <h2 className="font-bold text-[#1f3e34] text-lg mb-1">My Posts</h2>
        <p className="text-sm text-[#6a7d76] mb-4">Share announcements, questions, tips, or create a scheduled live lesson post.</p>
        {msg && <div className="alert alert-success mb-4">{msg}</div>}
        <form onSubmit={create} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="label">Type</label>
              <select className="input" value={form.type} onChange={e=>setForm({...form,type:e.target.value})}>
                <option value="POST">Post</option><option value="QUESTION">Question</option><option value="ANNOUNCEMENT">Announcement</option>
              </select>
            </div>
            <div><label className="label">Title (optional)</label><input className="input" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} /></div>
          </div>
          <div><label className="label">Content</label><textarea className="input min-h-[110px]" value={form.content} onChange={e=>setForm({...form,content:e.target.value})} required /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!form.createLesson} onChange={e=>setForm({...form,createLesson:e.target.checked})} />Create a Scheduled Lesson</label>
          {form.createLesson && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border border-[#dbe7e2] rounded-xl p-4">
              <div><label className="label">Lesson title</label><input className="input" value={form.lesson.title} onChange={e=>setForm({...form,lesson:{...form.lesson,title:e.target.value}})} /></div>
              <div><label className="label">Date & time</label><input className="input" type="datetime-local" value={form.lesson.scheduledAt} onChange={e=>setForm({...form,lesson:{...form.lesson,scheduledAt:e.target.value}})} /></div>
              <div className="md:col-span-2"><label className="label">Lesson description</label><textarea className="input min-h-[80px]" value={form.lesson.description} onChange={e=>setForm({...form,lesson:{...form.lesson,description:e.target.value}})} /></div>
              <div><label className="label">Duration (min)</label><input className="input" type="number" value={form.lesson.durationMinutes} onChange={e=>setForm({...form,lesson:{...form.lesson,durationMinutes:e.target.value}})} /></div>
              <div><label className="label">Price (DZD)</label><input className="input" type="number" value={form.lesson.priceDa} onChange={e=>setForm({...form,lesson:{...form.lesson,priceDa:e.target.value}})} /></div>
              <div><label className="label">Max participants</label><input className="input" type="number" value={form.lesson.maxSeats} onChange={e=>setForm({...form,lesson:{...form.lesson,maxSeats:e.target.value}})} /></div>
              <div><label className="label">Booking deadline</label><input className="input" type="datetime-local" value={form.lesson.bookingDeadline} onChange={e=>setForm({...form,lesson:{...form.lesson,bookingDeadline:e.target.value}})} /></div>
              <div className="md:col-span-2"><label className="label">Google Meet link (optional)</label><input className="input" value={form.lesson.meetLink} onChange={e=>setForm({...form,lesson:{...form.lesson,meetLink:e.target.value}})} /></div>
            </div>
          )}
          <button className="btn btn-primary" disabled={busy}>{busy?"...":"Publish post"}</button>
        </form>
      </div>

      <div className="space-y-4">
        {posts.map((p:any)=>(
          <div key={p.id} className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2"><span className="text-xs font-bold uppercase text-[#2e8b63]">{p.type}</span>{p.isPinned && <span className="text-xs text-[#8a6a1f]">Pinned</span>}</div>
                {p.title && <h3 className="font-bold text-[#1f3e34] mt-1">{p.title}</h3>}
                <p className="text-sm text-[#5f726c] mt-2 whitespace-pre-wrap">{p.content}</p>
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
        {posts.length===0 && <div className="card p-6 text-sm text-[#6a7d76]">No posts yet.</div>}
      </div>
    </div>
  );
}
