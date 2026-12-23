"use client";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";

const empty = { title:"", description:"", moduleName:"", academicLevel:"", scheduledAt:"", durationMinutes:60, priceDa:0, maxSeats:"", meetLink:"", bookingDeadline:"", status:"DRAFT" };

export function TeacherLiveLessonsPanel() {
  const { t } = useI18n();
  const [lessons, setLessons] = useState<any[]>([]);
  const [form, setForm] = useState<any>(empty);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  async function load() {
    const r = await fetch("/api/live-lessons?mine=true").then(r=>r.json()).catch(()=>({lessons:[]}));
    setLessons(r.lessons || []);
  }
  useEffect(()=>{ load(); }, []);

  async function create(e:any){
    e.preventDefault(); setBusy(true); setMsg(null);
    const payload = { ...form, priceDa: Number(form.priceDa||0), durationMinutes: Number(form.durationMinutes||60), maxSeats: form.maxSeats?Number(form.maxSeats):null };
    const r = await fetch('/api/live-lessons',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    const d = await r.json().catch(()=>({}));
    setBusy(false);
    if(!r.ok){ setMsg(d.error||'ERROR'); return; }
    setForm(empty); setMsg('Saved.'); load();
  }

  async function patchLesson(id:string, data:any){
    setBusy(true);
    await fetch(`/api/live-lessons/${id}`, {method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
    setBusy(false); load();
  }

  async function actBooking(lessonId:string, bookingId:string, action:string){
    setBusy(true);
    await fetch(`/api/live-lessons/${lessonId}/bookings/${bookingId}`, {method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({action})});
    setBusy(false); load();
  }

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <h2 className="font-bold text-[#1f3e34] text-lg mb-1">My Live Lessons</h2>
        <p className="text-sm text-[#6a7d76] mb-4">Create scheduled live lessons, manage paid participants, and share the Google Meet link with approved students only.</p>
        {msg && <div className="alert alert-success mb-4">{msg}</div>}
        <form onSubmit={create} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="label">Lesson title</label><input className="input" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} required /></div>
          <div><label className="label">Module / chapter</label><input className="input" value={form.moduleName} onChange={e=>setForm({...form,moduleName:e.target.value})} /></div>
          <div className="md:col-span-2"><label className="label">Description</label><textarea className="input min-h-[90px]" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} required /></div>
          <div><label className="label">Date & time</label><input className="input" type="datetime-local" value={form.scheduledAt} onChange={e=>setForm({...form,scheduledAt:e.target.value})} required /></div>
          <div><label className="label">Booking deadline (optional)</label><input className="input" type="datetime-local" value={form.bookingDeadline} onChange={e=>setForm({...form,bookingDeadline:e.target.value})} /></div>
          <div><label className="label">Duration (minutes)</label><input className="input" type="number" min="15" value={form.durationMinutes} onChange={e=>setForm({...form,durationMinutes:e.target.value})} /></div>
          <div><label className="label">Price (DZD)</label><input className="input" type="number" min="0" value={form.priceDa} onChange={e=>setForm({...form,priceDa:e.target.value})} /></div>
          <div><label className="label">Max seats (optional)</label><input className="input" type="number" min="1" value={form.maxSeats} onChange={e=>setForm({...form,maxSeats:e.target.value})} /></div>
          <div><label className="label">Google Meet link (optional)</label><input className="input" value={form.meetLink} onChange={e=>setForm({...form,meetLink:e.target.value})} placeholder="https://meet.google.com/..." /></div>
          <div className="md:col-span-2 flex gap-3">
            <button className="btn btn-primary" disabled={busy}>{busy?"...":"Save draft"}</button>
            <button type="button" className="btn btn-outline" disabled={busy} onClick={async()=>{ setBusy(true); setMsg(null); const payload={...form, status:"PUBLISHED", priceDa:Number(form.priceDa||0), durationMinutes:Number(form.durationMinutes||60), maxSeats: form.maxSeats?Number(form.maxSeats):null}; const r=await fetch('/api/live-lessons',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}); const d=await r.json().catch(()=>({})); setBusy(false); if(!r.ok){setMsg(d.error||'ERROR');return;} setForm(empty); setMsg('Published.'); load(); }}>Publish</button>
          </div>
        </form>
      </div>

      <div className="space-y-4">
        {lessons.map((l:any)=> {
          const paid = (l.bookings||[]).filter((b:any)=>b.paymentStatus==="CONFIRMED").length;
          const approved = (l.bookings||[]).filter((b:any)=>b.status==="APPROVED").length;
          const revenue = (l.bookings||[]).filter((b:any)=>b.paymentStatus==="CONFIRMED").reduce((a:number,b:any)=>a+(b.amountDa||0),0);
          const commission = (l.bookings||[]).reduce((a:number,b:any)=>a+(b.commissionDa||0),0);
          const net = (l.bookings||[]).reduce((a:number,b:any)=>a+(b.teacherNetDa||0),0);
          return (
            <div key={l.id} className="card p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-[#1f3e34] text-lg">{l.title}</h3>
                    <span className="text-xs px-2 py-1 rounded-full bg-[#edf6f2] text-[#1f5f4a] font-semibold">{l.status}</span>
                  </div>
                  <p className="text-sm text-[#6a7d76] mt-1">{new Date(l.scheduledAt).toLocaleString()} • {l.durationMinutes} min • {l.priceDa} DZD</p>
                  <p className="text-xs text-[#6a7d76] mt-1">Bookings: {l._count?.bookings||0} • Paid: {paid} • Approved: {approved} • Revenue: {revenue} DZD • Commission: {commission} DZD • Net: {net} DZD</p>
                </div>
                <div className="flex gap-2 flex-wrap">
                  {l.status!=="PUBLISHED" && <button className="btn btn-outline !py-2 !px-3 text-sm" onClick={()=>patchLesson(l.id,{status:"PUBLISHED"})}>Publish</button>}
                  {l.status!=="CANCELLED" && <button className="btn btn-outline !py-2 !px-3 text-sm" onClick={()=>patchLesson(l.id,{status:"CANCELLED"})}>Cancel</button>}
                  {l.status!=="COMPLETED" && <button className="btn btn-outline !py-2 !px-3 text-sm" onClick={()=>patchLesson(l.id,{status:"COMPLETED"})}>Complete</button>}
                  <button className="btn btn-primary !py-2 !px-3 text-sm" onClick={()=>setOpenId(openId===l.id?null:l.id)}>{openId===l.id?"Hide":"Manage"}</button>
                </div>
              </div>

              {openId===l.id && (
                <div className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div><label className="label">Google Meet link</label><input className="input" defaultValue={l.meetLink||""} onBlur={e=>{ if(e.target.value !== (l.meetLink||"")) patchLesson(l.id,{meetLink:e.target.value}); }} placeholder="https://meet.google.com/..." /></div>
                    <div className="flex items-end gap-2">
                      {l.meetLink && <a className="btn btn-outline !py-2 !px-3 text-sm" href={l.meetLink} target="_blank" rel="noreferrer">Open link</a>}
                      {l.meetLink && <button className="btn btn-outline !py-2 !px-3 text-sm" onClick={()=>navigator.clipboard?.writeText(l.meetLink)}>Copy link</button>}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <h4 className="font-semibold text-[#1f3e34]">Participants</h4>
                      <button className="btn btn-outline !py-2 !px-3 text-sm" onClick={async()=>{ for(const b of (l.bookings||[])){ if(b.paymentStatus==="CONFIRMED" && b.status!=="APPROVED") await actBooking(l.id,b.id,"APPROVE"); } }}>Approve all paid</button>
                    </div>
                    <div className="space-y-2">
                      {(l.bookings||[]).length===0 && <p className="text-sm text-[#6a7d76]">No bookings yet.</p>}
                      {(l.bookings||[]).map((b:any)=>(
                        <div key={b.id} className="border border-[#e2ece7] rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-medium text-[#1f3e34]">{b.student?.firstName} {b.student?.lastName}</p>
                            <p className="text-xs text-[#6a7d76]">Payment: {b.paymentStatus} • Access: {b.status} • {b.amountDa} DZD</p>
                          </div>
                          <div className="flex gap-2 flex-wrap">
                            {b.paymentStatus!=="CONFIRMED" && <button className="btn btn-outline !py-2 !px-3 text-sm" onClick={()=>actBooking(l.id,b.id,"CONFIRM_PAYMENT")}>Confirm payment</button>}
                            {b.status!=="APPROVED" && <button className="btn btn-primary !py-2 !px-3 text-sm" onClick={()=>actBooking(l.id,b.id,"APPROVE")}>Approve access</button>}
                            {b.status!=="REJECTED" && <button className="btn btn-outline !py-2 !px-3 text-sm" onClick={()=>actBooking(l.id,b.id,"REJECT")}>Reject</button>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {lessons.length===0 && <div className="card p-6 text-sm text-[#6a7d76]">No live lessons yet.</div>}
      </div>
    </div>
  );
}
