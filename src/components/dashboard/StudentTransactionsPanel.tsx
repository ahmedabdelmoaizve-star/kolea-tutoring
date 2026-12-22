"use client";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";

export function StudentTransactionsPanel() {
  const { t } = useI18n();
  const [txs, setTxs] = useState<any[]>([]);
  const [myId, setMyId] = useState<string>("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const r = await fetch("/api/passit/transactions").then(r=>r.json()).catch(()=>({transactions:[], studentId:""}));
    setTxs(r.transactions || []);
    setMyId(r.studentId || "");
  }
  useEffect(()=>{ load(); }, []);

  async function act(id:string, action:string, body:any = {}) {
    setBusy(id+action); setMsg(null);
    const r = await fetch(`/api/passit/transactions/${id}`, { method:"PATCH", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ action, ...body }) });
    const d = await r.json().catch(()=>({}));
    setBusy(null);
    if(!r.ok) { setMsg(d.error || "ERROR"); return; }
    load();
  }

  const purchases = txs.filter(x=>x.buyerId===myId);
  const sales = txs.filter(x=>x.sellerId===myId);

  const Card = ({x, role}:{x:any; role:"buyer"|"seller"}) => (
    <div className="border border-[#dbe7e2] rounded-xl p-4">
      <div className="flex flex-wrap justify-between gap-2">
        <div>
          <p className="font-semibold text-[#1f3e34]">{x.material?.title || "-"}</p>
          <p className="text-xs text-[#6a7d76]">{role==="buyer" ? `${t("seller")}: ${x.seller?.firstName||""} ${x.seller?.lastName||""}` : `${t("buyer")}: ${x.buyer?.firstName||""} ${x.buyer?.lastName||""}`}</p>
          <p className="text-xs text-[#6a7d76]">{t("agreedPrice")}: {x.agreedPriceDa} DZD • {t("commission")}: {x.commissionDa} DZD • {t("net")}: {x.sellerNetDa} DZD</p>
          <p className="text-xs mt-1"><span className="font-semibold">{t("status")}:</span> {x.status} • {t("paymentStatus")}: {x.paymentStatus}</p>
          <p className="text-[11px] text-[#7a8a85] mt-1">{t("manualPaymentNote")}</p>
        </div>
        <div className="flex flex-wrap gap-2 items-start">
          {role==="buyer" && x.status==="PENDING" && <button className="btn btn-outline !py-2 !px-3 text-xs" disabled={busy!==null} onClick={()=>act(x.id,"MARK_AWAITING_PAYMENT")}>{t("awaitingPayment")}</button>}
          {role==="seller" && ["PENDING","AWAITING_PAYMENT"].includes(x.status) && <button className="btn btn-outline !py-2 !px-3 text-xs" disabled={busy!==null} onClick={()=>act(x.id,"CONFIRM_PAYMENT")}>{t("confirmPaymentReceived")}</button>}
          {role==="seller" && ["AWAITING_DELIVERY","PAYMENT_CONFIRMED","PENDING","AWAITING_PAYMENT"].includes(x.status) && <button className="btn btn-outline !py-2 !px-3 text-xs" disabled={busy!==null} onClick={()=>act(x.id,"SELLER_CONFIRM_DELIVERY")}>{t("confirmDelivery")}</button>}
          {role==="buyer" && ["AWAITING_DELIVERY","PAYMENT_CONFIRMED","PENDING","AWAITING_PAYMENT"].includes(x.status) && <button className="btn btn-outline !py-2 !px-3 text-xs" disabled={busy!==null} onClick={()=>act(x.id,"BUYER_CONFIRM_RECEIPT")}>{t("confirmReceipt")}</button>}
          {["AWAITING_DELIVERY","PAYMENT_CONFIRMED","PENDING","AWAITING_PAYMENT"].includes(x.status) && <button className="btn btn-primary !py-2 !px-3 text-xs" disabled={busy!==null} onClick={()=>act(x.id,"COMPLETE")}>{t("markCompleted")}</button>}
          {!["COMPLETED","CANCELLED"].includes(x.status) && <button className="btn btn-outline !py-2 !px-3 text-xs" disabled={busy!==null} onClick={()=>act(x.id,"CANCEL")}>{t("cancel")}</button>}
        </div>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
      <div className="card p-6">
        <h2 className="font-bold text-[#1f3e34] text-lg mb-1">{t("myPurchases")}</h2>
        <p className="text-xs text-[#6a7d76] mb-4">{t("manualPaymentNote")}</p>
        {purchases.length===0 ? <p className="text-sm text-[#6a7d76]">{t("noTransactions")}</p> : <div className="space-y-3">{purchases.map(x=><Card key={x.id} x={x} role="buyer" />)}</div>}
      </div>
      <div className="card p-6">
        <h2 className="font-bold text-[#1f3e34] text-lg mb-1">{t("mySales")}</h2>
        <p className="text-xs text-[#6a7d76] mb-4">{t("manualPaymentNote")}</p>
        {sales.length===0 ? <p className="text-sm text-[#6a7d76]">{t("noTransactions")}</p> : <div className="space-y-3">{sales.map(x=><Card key={x.id} x={x} role="seller" />)}</div>}
      </div>
      {msg && <p className="text-sm text-red-600">{msg}</p>}
    </div>
  );
}
