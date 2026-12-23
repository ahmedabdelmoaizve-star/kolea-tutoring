"use client";
import { useEffect, useRef, useState } from "react";

const empty = { title:"", content:"", type:"POST", isPinned:false, createLesson:false, lesson:{ title:"", description:"", scheduledAt:"", durationMinutes:60, priceDa:0, maxSeats:"", meetLink:"", bookingDeadline:"", publishLesson:true } };

type Picked = { file: File; url: string; kind: "IMAGE"|"VIDEO" };

export function TeacherPostsPanel() {
  const [posts, setPosts] = useState<any[]>([]);
  const [form, setForm] = useState<any>(empty);
  const [msg, setMsg] = useState<string|null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Picked[]>([]);
  const [progress, setProgress] = useState<number>(0);
  const inputRef = useRef<HTMLInputElement>(null);

  async function load() {
    const me = await fetch('/api/auth/me').then(r=>r.json()).catch(()=>null);
    const tid = me?.user?.teacherProfile?.id || null;
    if(!tid) return;
    const r = await fetch(`/api/posts?teacherId=${tid}`).then(r=>r.json()).catch(()=>({posts:[]}));
    setPosts(r.posts||[]);
  }
  useEffect(()=>{ load(); },[]);

  function onFiles(list: FileList | null) {
    if(!list) return;
    const next: Picked[] = [];
    for (const file of Array.from(list)) {
      const isImage = ["image/jpeg","image/png","image/webp"].includes(file.type);
      const isVideo = ["video/mp4","video/webm"].includes(file.type);
      if (!isImage && !isVideo) { setMsg("Unsupported file type."); continue; }
      if (isImage && file.size > 2*1024*1024) { setMsg("Image max size is 2MB."); continue; }
      if (isVideo && file.size > 8*1024*1024) { setMsg("Video max size is 8MB."); continue; }
      next.push({ file, url: URL.createObjectURL(file), kind: isVideo ? "VIDEO" : "IMAGE" });
    }
    setPicked(prev => [...prev, ...next].slice(0,6));
  }

  function removePicked(i:number){
    setPicked(prev => { const copy=[...prev]; const [rm]=copy.splice(i,1); if(rm) URL.revokeObjectURL(rm.url); return copy; });
  }

  function reset(){
    picked.forEach(p=>URL.revokeObjectURL(p.url));
    setPicked([]); setForm(empty); setProgress(0);
  }

  async function create(e:any){
    e.preventDefault(); setBusy(true); setMsg(null); setProgress(0);
    const fd = new FormData();
    fd.append('type', form.createLesson ? 'LESSON' : form.type);
    fd.append('title', form.title || '');
    fd.append('content', form.content || '');
    fd.append('isPinned', String(!!form.isPinned));
    fd.append('createLesson', String(!!form.createLesson));
    if (form.createLesson) {
      fd.append('lesson', JSON.stringify({ ...form.lesson, priceDa:Number(form.lesson.priceDa||0), durationMinutes:Number(form.lesson.durationMinutes||60), maxSeats: form.lesson.maxSeats?Number(form.lesson.maxSeats):null }));
    }
    for (const p of picked) fd.append('files', p.file);

    // XHR for upload progress
    const d: any = await new Promise((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/posts');
      xhr.upload.onprogress = (evt) => { if (evt.lengthComputable) setProgress(Math.round((evt.loaded/evt.total)*100)); };
      xhr.onload = () => { try { resolve({ ok: xhr.status>=200 && xhr.status<300, data: JSON.parse(xhr.responseText) }); } catch { resolve({ ok:false, data:{error:'ERROR'} }); } };
      xhr.onerror = () => resolve({ ok:false, data:{error:'NETWORK_ERROR'} });
      xhr.send(fd);
    });

    setBusy(false);
    if(!d.ok){ setMsg(d.data?.error||'ERROR'); return; }
    reset(); setOpen(false); setMsg('Post published.'); load();
  }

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

      {open && (
        <div className="fixed inset-0 z-[120] bg-black/45 flex items-center justify-center p-4" onClick={(e)=>{ if(e.target===e.currentTarget && !busy) { setOpen(false); } }}>
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h3 className="font-bold text-[#1f3e34] text-xl">Create Post</h3>
              <button type="button" className="btn btn-ghost !py-2 !px-3" onClick={()=>!busy && setOpen(false)}>✕</button>
            </div>
            <form onSubmit={create} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><label className="label">Type</label>
                  <select className="input" value={form.type} onChange={e=>setForm({...form,type:e.target.value})}>
                    <option value="POST">Post</option><option value="QUESTION">Question</option><option value="ANNOUNCEMENT">Announcement</option>
                  </select>
                </div>
                <div><label className="label">Title (optional)</label><input className="input" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} /></div>
              </div>
              <div><label className="label">Content</label><textarea className="input min-h-[130px]" value={form.content} onChange={e=>setForm({...form,content:e.target.value})} placeholder="Write something for your students..." /></div>

              <div>
                <label className="label">Photos / Video</label>
                <div className="border border-dashed border-[#bfd7ca] rounded-xl p-4 bg-[#f7fbf9]">
                  <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" multiple className="hidden" onChange={e=>onFiles(e.target.files)} />
                  <div className="flex flex-wrap gap-2 items-center">
                    <button type="button" className="btn btn-outline !py-2 !px-3 text-sm" onClick={()=>inputRef.current?.click()}>Add media</button>
                    <span className="text-xs text-[#6a7d76]">JPG, PNG, WEBP, MP4, WEBM. Images up to 2MB, video up to 8MB.</span>
                  </div>
                  {picked.length>0 && (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-4">
                      {picked.map((p,i)=> (
                        <div key={i} className="relative rounded-xl overflow-hidden border border-[#dbe7e2] bg-white">
                          {p.kind==='IMAGE' ? (
                            <img src={p.url} alt={p.file.name} className="w-full h-36 object-cover" />
                          ) : (
                            <video src={p.url} controls className="w-full h-36 object-cover bg-black" />
                          )}
                          <button type="button" className="absolute top-2 right-2 bg-white/90 text-[#7a2e2e] rounded-full w-7 h-7 text-sm" onClick={()=>removePicked(i)}>✕</button>
                          <div className="px-2 py-1 text-[11px] text-[#5f726c] truncate">{p.file.name}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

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

              {busy && (
                <div>
                  <div className="h-2 bg-[#e8f1ed] rounded-full overflow-hidden"><div className="h-full bg-[#2e8b63] transition-all" style={{width:`${progress}%`}} /></div>
                  <p className="text-xs text-[#6a7d76] mt-1">Uploading... {progress}%</p>
                </div>
              )}

              <div className="flex gap-3 justify-end">
                <button type="button" className="btn btn-outline" onClick={()=>!busy && setOpen(false)}>Cancel</button>
                <button className="btn btn-primary" disabled={busy}>{busy?"Publishing...":"Publish"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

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
