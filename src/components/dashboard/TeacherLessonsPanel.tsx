"use client";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";

const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

export function TeacherLessonsPanel() {
  const { t } = useI18n();
  const [profile, setProfile] = useState<any>(null);
  const [bookings, setBookings] = useState<any[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const [p, b] = await Promise.all([
      fetch("/api/tutoring/profile").then(r=>r.json()).catch(()=>({profile:null})),
      fetch("/api/bookings").then(r=>r.json()).catch(()=>({bookings:[]})),
    ]);
    setProfile(p.profile || { isActive:false, title:"", description:"", teachingMethod:"", priceIndividual:"", priceGroup:"", formatOnline:true, formatInPerson:false, targetLevels:"", availabilityNote:"", slots:[] });
    setBookings(b.bookings || []);
  }
  useEffect(()=>{ load(); }, []);

  function setField(k:string,v:any){ setProfile((p:any)=>({ ...p, [k]: v })); }
  function addSlot(){ setProfile((p:any)=>({ ...p, slots:[...(p.slots||[]), { dayOfWeek:1, startTime:"09:00", endTime:"10:00", isActive:true }] })); }
  function updateSlot(i:number,k:string,v:any){ setProfile((p:any)=>{ const slots=[...(p.slots||[])]; slots[i]={...slots[i],[k]:v}; return {...p, slots}; }); }
  function removeSlot(i:number){ setProfile((p:any)=>({ ...p, slots:(p.slots||[]).filter((_:any,idx:number)=>idx!==i) })); }

  async function save(){
    setBusy(true); setMsg(null);
    const res = await fetch("/api/tutoring/profile", { method:"PUT", headers:{"Content-Type":"application/json"}, body: JSON.stringify(profile) });
    const d = await res.json().catch(()=>({}));
    setBusy(false);
    if(!res.ok) { setMsg(d.error || "ERROR"); return; }
    setProfile(d.profile); setMsg(t("serviceSaved"));
  }

  async function actBooking(id:string, payload:any){
    setBusy(true);
    const res = await fetch(`/api/bookings/${id}`, { method:"PATCH", headers:{"Content-Type":"application/json"}, body: JSON.stringify(payload) });
    setBusy(false);
    if(res.ok) load();
  }

  if(!profile) return <div className="card p-6">...</div>;
  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-bold text-[#1f3e34] text-lg">{t("tutoringService")}</h2>
            <p className="text-sm text-[#6a7d76]">{t("myLessonsDesc")}</p>
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={!!profile.isActive} onChange={e=>setField("isActive", e.target.checked)} />
            {profile.isActive ? t("serviceActive") : t("serviceInactive")}
          </label>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="label">{t("adTitle")}</label><input className="input" value={profile.title||""} onChange={e=>setField("title",e.target.value)} /></div>
          <div><label className="label">{t("priceIndividual")}</label><input className="input" type="number" value={profile.priceIndividual ?? ""} onChange={e=>setField("priceIndividual", e.target.value)} /></div>
          <div><label className="label">{t("priceGroup")}</label><input className="input" type="number" value={profile.priceGroup ?? ""} onChange={e=>setField("priceGroup", e.target.value)} /></div>
          <div><label className="label">{t("targetLevels") || "Target levels"}</label><input className="input" value={profile.targetLevels||""} onChange={e=>setField("targetLevels",e.target.value)} /></div>
          <div className="md:col-span-2"><label className="label">{t("description")}</label><textarea className="input min-h-[90px]" value={profile.description||""} onChange={e=>setField("description",e.target.value)} /></div>
          <div className="md:col-span-2"><label className="label">{t("teachingMethodLabel")}</label><textarea className="input min-h-[90px]" value={profile.teachingMethod||""} onChange={e=>setField("teachingMethod",e.target.value)} /></div>
          <div className="flex gap-4 items-center">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!profile.formatOnline} onChange={e=>setField("formatOnline",e.target.checked)} />{t("formatOnline")}</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!profile.formatInPerson} onChange={e=>setField("formatInPerson",e.target.checked)} />{t("formatInPerson")}</label>
          </div>
          <div><label className="label">{t("availability")}</label><input className="input" value={profile.availabilityNote||""} onChange={e=>setField("availabilityNote",e.target.value)} /></div>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-[#1f3e34]">{t("availability")}</h3>
            <button type="button" className="btn btn-outline !py-2 !px-3 text-sm" onClick={addSlot}>{t("addSlot")}</button>
          </div>
          <div className="space-y-2">
            {(profile.slots||[]).map((s:any,i:number)=>(
              <div key={i} className="grid grid-cols-2 md:grid-cols-5 gap-2 items-end">
                <div><label className="label">{t("day")}</label>
                  <select className="input" value={s.dayOfWeek} onChange={e=>updateSlot(i,"dayOfWeek",Number(e.target.value))}>
                    {DAYS.map((d,idx)=><option key={idx} value={idx}>{d}</option>)}
                  </select>
                </div>
                <div><label className="label">{t("start")}</label><input className="input" type="time" value={s.startTime} onChange={e=>updateSlot(i,"startTime",e.target.value)} /></div>
                <div><label className="label">{t("end")}</label><input className="input" type="time" value={s.endTime} onChange={e=>updateSlot(i,"endTime",e.target.value)} /></div>
                <label className="flex items-center gap-2 text-sm pb-3"><input type="checkbox" checked={s.isActive!==false} onChange={e=>updateSlot(i,"isActive",e.target.checked)} />{t("active")}</label>
                <button type="button" className="btn btn-outline !py-2 !px-3 text-sm" onClick={()=>removeSlot(i)}>{t("removeSlot")}</button>
              </div>
            ))}
          </div>
        </div>

        {msg && <p className="mt-4 text-sm text-[#1f5f4a] font-medium">{msg}</p>}
        <button type="button" className="btn btn-primary mt-5" disabled={busy} onClick={save}>{busy? t("saving"): t("saveService")}</button>
      </div>

      <div className="card p-6">
        <h2 className="font-bold text-[#1f3e34] text-lg mb-4">{t("myBookings")}</h2>
        {bookings.length===0 ? <p className="text-sm text-[#6a7d76]">{t("noBookings")}</p> : (
          <div className="space-y-3">
            {bookings.map((b:any)=>(
              <div key={b.id} className="border border-[#dbe7e2] rounded-xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#1f3e34]">{b.student?.firstName} {b.student?.lastName} — {b.subject?.nameFr || b.subject?.nameAr}</p>
                    <p className="text-xs text-[#6a7d76]">{t("requestedTime")}: {b.requestedDate ? new Date(b.requestedDate).toLocaleDateString() : "-"} {b.requestedTime || ""} {b.lessonType ? `• ${b.lessonType}` : ""} {b.lessonFormat ? `• ${b.lessonFormat}` : ""}</p>
                    {b.priceDa ? <p className="text-xs text-[#6a7d76]">{t("lessonPrice")}: {b.priceDa} DZD • {t("commission")}: {b.commissionDa ?? 0} DZD • {t("teacherEarnings")}: {b.teacherEarningsDa ?? b.priceDa} DZD</p> : null}
                    <p className="text-xs mt-1"><span className="font-semibold">{t("status")}:</span> {b.status} • {t("paymentStatus")}: {b.paymentStatus || "UNPAID"}</p>
                    {b.proposedDate && <p className="text-xs text-[#8a6a1f]">{t("proposedTime")}: {new Date(b.proposedDate).toLocaleDateString()} {b.proposedTime||""}</p>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {b.status === "PENDING" && <button className="btn btn-primary !py-2 !px-3 text-sm" disabled={busy} onClick={()=>actBooking(b.id,{status:"ACCEPTED"})}>{t("accept")}</button>}
                    {b.status === "PENDING" && <button className="btn btn-outline !py-2 !px-3 text-sm" disabled={busy} onClick={()=>actBooking(b.id,{status:"REJECTED"})}>{t("reject")}</button>}
                    {b.status === "ACCEPTED" && b.paymentStatus !== "CONFIRMED" && b.priceDa > 0 && <button className="btn btn-outline !py-2 !px-3 text-sm" disabled={busy} onClick={()=>actBooking(b.id,{paymentStatus:"CONFIRMED"})}>{t("markPaid")}</button>}
                    {b.status === "ACCEPTED" && <button className="btn btn-primary !py-2 !px-3 text-sm" disabled={busy} onClick={()=>actBooking(b.id,{status:"COMPLETED"})}>{t("complete")}</button>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
