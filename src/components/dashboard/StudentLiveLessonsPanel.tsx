"use client";
import { useEffect, useState } from "react";

export function StudentLiveLessonsPanel() {
  const [upcoming, setUpcoming] = useState<any[]>([]);
  const [mine, setMine] = useState<any[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function load() {
    const [u, m] = await Promise.all([
      fetch('/api/live-lessons?upcoming=true').then(r=>r.json()).catch(()=>({lessons:[]})),
      fetch('/api/live-lessons?mine=true').then(r=>r.json()).catch(()=>({bookings:[]})),
    ]);
    setUpcoming(u.lessons || []);
    setMine(m.bookings || []);
  }
  useEffect(()=>{ load(); }, []);

  async function book(id:string){
    setBusy(id); setMsg(null);
    const r = await fetch(`/api/live-lessons/${id}/book`, { method:'POST' });
    const d = await r.json().catch(()=>({}));
    setBusy(null);
    if(!r.ok){ setMsg(d.error || 'ERROR'); return; }
    setMsg('Booking created. Payment confirmation is required before approval.');
    load();
  }

  return (
    <div className="space-y-6">
      <div className="card p-5">
        <h2 className="font-bold text-[#1f3e34] text-lg mb-1">My Live Lessons</h2>
        <p className="text-sm text-[#6a7d76] mb-4">Your booked live lessons. The Google Meet link appears only after payment confirmation and teacher approval.</p>
        {msg && <div className="alert alert-success mb-4">{msg}</div>}
        {mine.length===0 ? <p className="text-sm text-[#6a7d76]">No live lesson bookings yet.</p> : (
          <div className="space-y-3">
            {mine.map((b:any)=> (
              <div key={b.id} className="border border-[#e2ece7] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-[#1f3e34]">{b.lesson?.title}</p>
                  <p className="text-xs text-[#6a7d76]">{b.lesson?.teacher?.firstName} {b.lesson?.teacher?.lastName} • {b.lesson?.scheduledAt ? new Date(b.lesson.scheduledAt).toLocaleString() : ""}</p>
                  <p className="text-xs text-[#6a7d76] mt-1">Payment: <b>{b.paymentStatus}</b> • Access: <b>{b.status}</b> • {b.amountDa} DZD</p>
                </div>
                <div className="flex gap-2 flex-wrap">
                  {b.lesson?.meetLink && b.status==='APPROVED' && b.paymentStatus==='CONFIRMED' ? (
                    <a className="btn btn-primary !py-2 !px-3 text-sm" href={b.lesson.meetLink} target="_blank" rel="noreferrer">Join Google Meet</a>
                  ) : (
                    <span className="text-xs text-[#7a8a85]">{b.paymentStatus!=="CONFIRMED" ? "Awaiting payment confirmation" : b.status!=="APPROVED" ? "Awaiting teacher approval" : "Meet link not available yet"}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card p-5">
        <h2 className="font-bold text-[#1f3e34] text-lg mb-1">Upcoming Live Lessons</h2>
        <p className="text-sm text-[#6a7d76] mb-4">Book a seat in a scheduled lesson.</p>
        {upcoming.length===0 ? <p className="text-sm text-[#6a7d76]">No upcoming live lessons.</p> : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {upcoming.map((l:any)=> {
              const my = l.myBooking;
              const full = l.maxSeats ? (l._count?.bookings||0) >= l.maxSeats : false;
              return (
                <div key={l.id} className="border border-[#dbe7e2] rounded-xl p-4">
                  <p className="font-semibold text-[#1f3e34]">{l.title}</p>
                  <p className="text-xs text-[#6a7d76] mt-1">{l.teacher?.firstName} {l.teacher?.lastName}</p>
                  <p className="text-sm text-[#5f726c] mt-2 line-clamp-2">{l.description}</p>
                  <p className="text-xs text-[#6a7d76] mt-2">{new Date(l.scheduledAt).toLocaleString()} • {l.durationMinutes} min</p>
                  <p className="text-sm font-bold text-[#1f5f4a] mt-2">{l.priceDa > 0 ? `${l.priceDa} DZD` : "Free"}</p>
                  <div className="mt-3">
                    {my ? (
                      <span className="text-xs font-semibold text-[#1f5f4a]">Booked ({my.status}/{my.paymentStatus})</span>
                    ) : (
                      <button className="btn btn-primary !py-2 !px-3 text-sm" disabled={busy===l.id || full} onClick={()=>book(l.id)}>{full?"Full":busy===l.id?"...":"Book seat"}</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
