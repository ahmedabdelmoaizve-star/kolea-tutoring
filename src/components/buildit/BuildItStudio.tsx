"use client";
import { useEffect, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import Link from "next/link";

export function BuildItStudio() {
  const [profile,setProfile]=useState<any>(null);
  const [courses,setCourses]=useState<any[]>([]);
  const [form,setForm]=useState<any>({displayName:"",bio:"",skills:""});
  const [course,setCourse]=useState<any>({title:"",description:"",category:"Programming",level:"BEGINNER",priceDa:0,isFree:true});
  const [msg,setMsg]=useState<string|null>(null);
  const [busy,setBusy]=useState(false);
  const [moduleTitle,setModuleTitle]=useState("");
  const [lesson,setLesson]=useState<any>({courseId:"",moduleId:"",title:"",content:"",videoUrl:"",isPreview:false});
  const [txs,setTxs]=useState<any[]>([]);

  async function load(){
    const p=await fetch('/api/buildit/creator').then(r=>r.json()).catch(()=>({}));
    setProfile(p.profile||null);
    if(p.profile){ setForm({displayName:p.profile.displayName||"",bio:p.profile.bio||"",skills:p.profile.skills||""}); }
    const c=await fetch('/api/buildit/courses?mine=true').then(r=>r.json()).catch(()=>({courses:[]}));
    setCourses(c.courses||[]);
    const t=await fetch('/api/buildit/transactions').then(r=>r.json()).catch(()=>({transactions:[]}));
    setTxs(t.transactions||[]);
  }
  useEffect(()=>{ load(); },[]);

  async function saveProfile(e:any){ e.preventDefault(); setBusy(true); setMsg(null);
    const r=await fetch('/api/buildit/creator',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(form)});
    setBusy(false); if(r.ok){ setMsg('Saved.'); load(); } else { const d=await r.json().catch(()=>({})); setMsg(d.error||'ERROR'); }
  }
  async function createCourse(e:any){ e.preventDefault(); setBusy(true); setMsg(null);
    const r=await fetch('/api/buildit/courses',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(course)});
    setBusy(false); if(r.ok){ setMsg('Course created (draft).'); setCourse({title:"",description:"",category:"Programming",level:"BEGINNER",priceDa:0,isFree:true}); load(); } else { const d=await r.json().catch(()=>({})); setMsg(d.error||'ERROR'); }
  }
  async function addModule(courseId:string){ if(!moduleTitle.trim()) return; setBusy(true);
    await fetch(`/api/buildit/courses/${courseId}/modules`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'module',title:moduleTitle})});
    setModuleTitle(""); setBusy(false); load();
  }
  async function addLesson(e:any){ e.preventDefault(); if(!lesson.courseId||!lesson.moduleId||!lesson.title) return; setBusy(true);
    await fetch(`/api/buildit/courses/${lesson.courseId}/modules`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'lesson',...lesson})});
    setLesson({...lesson,title:"",content:"",videoUrl:"",isPreview:false}); setBusy(false); load();
  }
  async function setStatus(id:string,status:string){ await fetch(`/api/buildit/courses/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({status})}); load(); }
  async function confirmTx(id:string,action:string){ await fetch(`/api/buildit/transactions/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({action})}); load(); }

  const gross = txs.filter(t=>t.status==='COMPLETED').reduce((a:number,t:any)=>a+(t.amountDa||0),0);
  const commission = txs.filter(t=>t.status==='COMPLETED').reduce((a:number,t:any)=>a+(t.commissionDa||0),0);
  const net = txs.filter(t=>t.status==='COMPLETED').reduce((a:number,t:any)=>a+(t.creatorNetDa||0),0);

  return (
    <div className="min-h-screen page-bg">
      <SiteHeader />
      <main className="container-shell py-10">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div><p className="passit-eyebrow"><span className="passit-eyebrow-dot" />Build It</p><h1 className="text-3xl font-extrabold text-[#163f31] mt-2" style={{fontFamily:"var(--font-display)"}}>Creator Studio</h1></div>
          <Link href="/buildit" className="btn btn-outline">Explore courses</Link>
        </div>
        {msg && <div className="alert alert-success mb-4">{msg}</div>}

        {!profile ? (
          <div className="card p-6 max-w-2xl">
            <h2 className="font-bold text-[#1f3e34] text-lg mb-4">Become a Creator</h2>
            <form onSubmit={saveProfile} className="space-y-4">
              <div><label className="label">Display name</label><input className="input" value={form.displayName} onChange={e=>setForm({...form,displayName:e.target.value})} required /></div>
              <div><label className="label">Bio</label><textarea className="input min-h-[100px]" value={form.bio} onChange={e=>setForm({...form,bio:e.target.value})} /></div>
              <div><label className="label">Skills</label><input className="input" value={form.skills} onChange={e=>setForm({...form,skills:e.target.value})} placeholder="Design, Programming..." /></div>
              <button className="btn btn-primary" disabled={busy}>{busy?"...":"Create creator profile"}</button>
            </form>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="card p-5"><p className="text-xs text-[#6a7d76]">Courses</p><p className="text-2xl font-extrabold text-[#1f5f4a]">{courses.length}</p></div>
              <div className="card p-5"><p className="text-xs text-[#6a7d76]">Gross sales</p><p className="text-2xl font-extrabold text-[#1f5f4a]">{gross} DZD</p></div>
              <div className="card p-5"><p className="text-xs text-[#6a7d76]">Commission</p><p className="text-2xl font-extrabold text-[#1f5f4a]">{commission} DZD</p></div>
              <div className="card p-5"><p className="text-xs text-[#6a7d76]">Net earnings</p><p className="text-2xl font-extrabold text-[#1f5f4a]">{net} DZD</p></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card p-6">
                <h2 className="font-bold text-[#1f3e34] text-lg mb-4">Create course</h2>
                <form onSubmit={createCourse} className="space-y-3">
                  <input className="input" placeholder="Course title" value={course.title} onChange={e=>setCourse({...course,title:e.target.value})} required />
                  <textarea className="input min-h-[100px]" placeholder="Description" value={course.description} onChange={e=>setCourse({...course,description:e.target.value})} required />
                  <div className="grid grid-cols-2 gap-3">
                    <input className="input" placeholder="Category" value={course.category} onChange={e=>setCourse({...course,category:e.target.value})} />
                    <select className="input" value={course.level} onChange={e=>setCourse({...course,level:e.target.value})}><option value="BEGINNER">Beginner</option><option value="INTERMEDIATE">Intermediate</option><option value="ADVANCED">Advanced</option></select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input className="input" type="number" placeholder="Price DZD" value={course.priceDa} onChange={e=>setCourse({...course,priceDa:Number(e.target.value),isFree:Number(e.target.value)<=0})} />
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!course.isFree} onChange={e=>setCourse({...course,isFree:e.target.checked,priceDa:e.target.checked?0:course.priceDa})} />Free course</label>
                  </div>
                  <button className="btn btn-primary" disabled={busy}>Create draft</button>
                </form>
              </div>

              <div className="card p-6">
                <h2 className="font-bold text-[#1f3e34] text-lg mb-4">Add lesson</h2>
                <form onSubmit={addLesson} className="space-y-3">
                  <select className="input" value={lesson.courseId} onChange={e=>setLesson({...lesson,courseId:e.target.value,moduleId:""})}>
                    <option value="">Select course</option>
                    {courses.map((c:any)=><option key={c.id} value={c.id}>{c.title}</option>)}
                  </select>
                  <select className="input" value={lesson.moduleId} onChange={e=>setLesson({...lesson,moduleId:e.target.value})}>
                    <option value="">Select module</option>
                    {(courses.find((c:any)=>c.id===lesson.courseId)?.modules||[]).map((m:any)=><option key={m.id} value={m.id}>{m.title}</option>)}
                  </select>
                  <input className="input" placeholder="Lesson title" value={lesson.title} onChange={e=>setLesson({...lesson,title:e.target.value})} />
                  <input className="input" placeholder="Video URL (optional)" value={lesson.videoUrl} onChange={e=>setLesson({...lesson,videoUrl:e.target.value})} />
                  <textarea className="input min-h-[90px]" placeholder="Lesson content" value={lesson.content} onChange={e=>setLesson({...lesson,content:e.target.value})} />
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!lesson.isPreview} onChange={e=>setLesson({...lesson,isPreview:e.target.checked})} />Free preview</label>
                  <button className="btn btn-primary" disabled={busy}>Add lesson</button>
                </form>
              </div>
            </div>

            <div className="card p-6">
              <h2 className="font-bold text-[#1f3e34] text-lg mb-4">My courses</h2>
              <div className="space-y-4">
                {courses.map((c:any)=>(
                  <div key={c.id} className="border border-[#dbe7e2] rounded-xl p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-[#1f3e34]">{c.title} <span className="text-xs text-[#6a7d76]">({c.status})</span></p>
                        <p className="text-xs text-[#6a7d76]">{c._count?.enrollments||0} students • {c.modules?.length||0} modules</p>
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        <button className="btn btn-outline !py-2 !px-3 text-sm" onClick={()=>setStatus(c.id, c.status==="PUBLISHED"?"DRAFT":"PUBLISHED")}>{c.status==="PUBLISHED"?"Unpublish":"Publish"}</button>
                        <Link href={`/buildit/courses/${c.id}`} className="btn btn-outline !py-2 !px-3 text-sm">View</Link>
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <input className="input" placeholder="New module title" value={moduleTitle} onChange={e=>setModuleTitle(e.target.value)} />
                      <button className="btn btn-outline !py-2 !px-3 text-sm" onClick={()=>addModule(c.id)}>Add module</button>
                    </div>
                    {c.modules?.length>0 && <p className="text-xs text-[#6a7d76] mt-2">Modules: {c.modules.map((m:any)=>m.title).join(", ")}</p>}
                  </div>
                ))}
                {courses.length===0 && <p className="text-sm text-[#6a7d76]">No courses yet.</p>}
              </div>
            </div>

            <div className="card p-6">
              <h2 className="font-bold text-[#1f3e34] text-lg mb-4">Transactions</h2>
              <div className="space-y-3">
                {txs.map((t:any)=>(
                  <div key={t.id} className="border border-[#dbe7e2] rounded-xl p-4 flex flex-wrap justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#1f3e34]">{t.course?.title || "Course"}</p>
                      <p className="text-xs text-[#6a7d76]">{t.student?.firstName || ""} {t.student?.lastName || ""} • {t.amountDa} DZD • commission {t.commissionDa} DZD • net {t.creatorNetDa} DZD</p>
                      <p className="text-xs text-[#6a7d76]">{t.status} / {t.paymentStatus}</p>
                    </div>
                    <div className="flex gap-2">
                      {t.status!=="COMPLETED" && t.paymentStatus!=="CONFIRMED" && <button className="btn btn-outline !py-2 !px-3 text-sm" onClick={()=>confirmTx(t.id,"CONFIRM_PAYMENT")}>Confirm payment</button>}
                      {t.status!=="COMPLETED" && <button className="btn btn-primary !py-2 !px-3 text-sm" onClick={()=>confirmTx(t.id,"COMPLETE")}>Complete</button>}
                    </div>
                  </div>
                ))}
                {txs.length===0 && <p className="text-sm text-[#6a7d76]">No transactions yet.</p>}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
