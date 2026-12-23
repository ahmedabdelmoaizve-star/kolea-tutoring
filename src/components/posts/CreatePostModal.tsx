"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const empty = { title:"", content:"", type:"POST", isPinned:false, createLesson:false, lesson:{ title:"", description:"", scheduledAt:"", durationMinutes:60, priceDa:0, maxSeats:"", meetLink:"", bookingDeadline:"", publishLesson:true } };
type Picked = { file: File; url: string; kind: "IMAGE"|"VIDEO" };

export function CreatePostModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated?: () => void }) {
  const [form, setForm] = useState<any>(empty);
  const [msg, setMsg] = useState<string|null>(null);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<Picked[]>([]);
  const [progress, setProgress] = useState<number>(0);
  const inputRef = useRef<HTMLInputElement>(null);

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
  function removePicked(i:number){ setPicked(prev => { const copy=[...prev]; const [rm]=copy.splice(i,1); if(rm) URL.revokeObjectURL(rm.url); return copy; }); }
  function reset(){ picked.forEach(p=>URL.revokeObjectURL(p.url)); setPicked([]); setForm(empty); setProgress(0); setMsg(null); }
  function close(){ if(busy) return; reset(); onClose(); }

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
    reset(); onClose(); onCreated?.();
  }

  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!open || !mounted) return null;
  return createPortal(
    <div className="fixed inset-0 z-[120] overflow-y-auto">
      <div className="min-h-full flex items-center justify-center p-4 sm:p-6">
        <div className="fixed inset-0 bg-black/50" onClick={close} />
        <div className="relative bg-white rounded-2xl w-full max-w-2xl max-h-[calc(100vh-2rem)] overflow-y-auto p-5 sm:p-6 shadow-2xl my-auto">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#6a8a7d]">EduPlus</p>
              <h3 className="font-bold text-[#1f3e34] text-xl sm:text-2xl mt-1">Create Post</h3>
            </div>
            <button type="button" className="w-10 h-10 rounded-xl border border-[#dbe7e2] bg-white text-[#5f726c] hover:bg-[#f7faf9] grid place-items-center" onClick={close} aria-label="Close">✕</button>
          </div>
        {msg && <div className="alert alert-error mb-4">{msg}</div>}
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
                      {p.kind==='IMAGE' ? (<img src={p.url} alt={p.file.name} className="w-full h-36 object-cover" />) : (<video src={p.url} controls className="w-full h-36 object-cover bg-black" />)}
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
            <button type="button" className="btn btn-outline" onClick={close}>Cancel</button>
            <button className="btn btn-primary" disabled={busy}>{busy?"Publishing...":"Publish"}</button>
          </div>
        </form>
        </div>
      </div>
    </div>,
    document.body
  );
}
