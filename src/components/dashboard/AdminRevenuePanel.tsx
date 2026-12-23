"use client";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";

export function AdminRevenuePanel() {
  const { t } = useI18n();
  const [data, setData] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const r = await fetch("/api/admin/revenue").then(r=>r.json()).catch(()=>null);
    if (r && !r.error) { setData(r); setSettings(r.settings); }
  }
  useEffect(()=>{ load(); }, []);

  async function saveSettings() {
    setBusy(true); setMsg(null);
    const r = await fetch("/api/admin/settings", { method:"PUT", headers:{"Content-Type":"application/json"}, body: JSON.stringify(settings) });
    const d = await r.json().catch(()=>({}));
    setBusy(false);
    if(!r.ok) { setMsg(d.error || "ERROR"); return; }
    setSettings(d.settings); setMsg(t("settingsSaved")); load();
  }

  if(!data) return <div className="card p-6">...</div>;
  const maxMonth = Math.max(1, ...((data.monthly||[]).map((m:any)=> Math.max(m.lessons+m.passit, m.lessonCommission+m.passitCommission))));
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-5"><p className="text-xs text-[#6a7d76]">{t("lessonRevenue")}</p><p className="text-2xl font-extrabold text-[#1f5f4a]">{data.lessons.totalRevenue} DZD</p><p className="text-xs text-[#6a7d76]">{t("commission")}: {data.lessons.totalCommission} DZD</p></div>
        <div className="card p-5"><p className="text-xs text-[#6a7d76]">{t("passitRevenue")}</p><p className="text-2xl font-extrabold text-[#1f5f4a]">{data.passit.totalRevenue} DZD</p><p className="text-xs text-[#6a7d76]">{t("commission")}: {data.passit.totalCommission} DZD</p></div>
        <div className="card p-5"><p className="text-xs text-[#6a7d76]">Build It</p><p className="text-2xl font-extrabold text-[#1f5f4a]">{data.buildit?.totalRevenue||0} DZD</p><p className="text-xs text-[#6a7d76]">{t("commission")}: {data.buildit?.totalCommission||0} DZD</p></div>
        <div className="card p-5"><p className="text-xs text-[#6a7d76]">{t("totalCommission")}</p><p className="text-2xl font-extrabold text-[#1f5f4a]">{(data.lessons.totalCommission||0)+(data.passit.totalCommission||0)+(data.buildit?.totalCommission||0)} DZD</p><p className="text-xs text-[#6a7d76]">{t("totalRevenue")}: {(data.lessons.totalRevenue||0)+(data.passit.totalRevenue||0)+(data.buildit?.totalRevenue||0)} DZD</p></div>
        <div className="card p-5"><p className="text-xs text-[#6a7d76]">{t("pendingPayments")}</p><p className="text-2xl font-extrabold text-[#1f5f4a]">{(data.lessons.pendingCount||0)+(data.passit.pendingCount||0)+(data.buildit?.pendingCount||0)}</p><p className="text-xs text-[#6a7d76]">{t("lessons")}: {data.lessons.pendingCount} • Pass It: {data.passit.pendingCount} • Build It: {data.buildit?.pendingCount||0}</p></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="font-bold text-[#1f3e34] mb-4">{t("lessons")}</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span>{t("completedLessons")}</span><b>{data.lessons.completedCount}</b></div>
            <div className="flex justify-between"><span>{t("totalRevenue")}</span><b>{data.lessons.totalRevenue} DZD</b></div>
            <div className="flex justify-between"><span>{t("totalCommission")}</span><b>{data.lessons.totalCommission} DZD</b></div>
            <div className="flex justify-between"><span>{t("teacherEarnings")}</span><b>{data.lessons.teacherEarnings} DZD</b></div>
          </div>
        </div>
        <div className="card p-6">
          <h3 className="font-bold text-[#1f3e34] mb-4">Pass It</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span>{t("completedSales")}</span><b>{data.passit.completedCount}</b></div>
            <div className="flex justify-between"><span>{t("totalRevenue")}</span><b>{data.passit.totalRevenue} DZD</b></div>
            <div className="flex justify-between"><span>{t("totalCommission")}</span><b>{data.passit.totalCommission} DZD</b></div>
            <div className="flex justify-between"><span>{t("totalEarnings")}</span><b>{data.passit.sellerEarnings} DZD</b></div>
          </div>
        </div>
      </div>

      <div className="card p-6">
        <h3 className="font-bold text-[#1f3e34] mb-4">{t("monthlyRevenue")}</h3>
        {(data.monthly||[]).length===0 ? <p className="text-sm text-[#6a7d76]">{t("noResults")}</p> : (
          <div className="space-y-3">
            {data.monthly.map((m:any)=>(
              <div key={m.month}>
                <div className="flex justify-between text-xs text-[#6a7d76] mb-1"><span>{m.month}</span><span>{m.lessons+m.passit} DZD</span></div>
                <div className="h-3 rounded-full bg-[#edf5f1] overflow-hidden flex">
                  <div style={{width:`${(m.lessons/maxMonth)*100}%`}} className="bg-[#2e8b63]" />
                  <div style={{width:`${(m.passit/maxMonth)*100}%`}} className="bg-[#7cc9a7]" />
                </div>
              </div>
            ))}
            <div className="flex gap-4 text-xs text-[#6a7d76]"><span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded bg-[#2e8b63]" />{t("lessons")}</span><span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded bg-[#7cc9a7]" />Pass It</span></div>
          </div>
        )}
      </div>

      <div className="card p-6">
        <h3 className="font-bold text-[#1f3e34] mb-4">{t("settings")}</h3>
        {settings && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="label">{t("lessons")} {t("commissionPercent")}</label><input className="input" type="number" min="0" max="100" value={settings.lessonCommissionPercent} onChange={e=>setSettings({...settings, lessonCommissionPercent:Number(e.target.value)})} /></div>
            <div><label className="label">Pass It {t("commissionPercent")}</label><input className="input" type="number" min="0" max="100" value={settings.passitCommissionPercent} onChange={e=>setSettings({...settings, passitCommissionPercent:Number(e.target.value)})} /></div>
            <div><label className="label">Build It {t("commissionPercent")}</label><input className="input" type="number" min="0" max="100" value={settings.builditCommissionPercent ?? 20} onChange={e=>setSettings({...settings, builditCommissionPercent:Number(e.target.value)})} /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!settings.lessonsMonetizationEnabled} onChange={e=>setSettings({...settings, lessonsMonetizationEnabled:e.target.checked})} />{t("enableLessonsMonetization")}</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!settings.passitMonetizationEnabled} onChange={e=>setSettings({...settings, passitMonetizationEnabled:e.target.checked})} />{t("enablePassitMonetization")}</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.builditMonetizationEnabled !== false} onChange={e=>setSettings({...settings, builditMonetizationEnabled:e.target.checked})} />Build It monetization</label>
          </div>
        )}
        {msg && <p className="text-sm text-[#1f5f4a] mt-3">{msg}</p>}
        <button className="btn btn-primary mt-4" disabled={busy} onClick={saveSettings}>{busy? t("saving"): t("saveSettings")}</button>
        <p className="text-xs text-[#6a7d76] mt-3">{t("manualPaymentNote")}</p>
      </div>
    </div>
  );
}
