"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { formatMaterialPrice } from "@/lib/passit";
import { useI18n } from "@/lib/i18n";

export function MaterialDetail() {
  const { lang, t } = useI18n();
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const router = useRouter();
  const [material, setMaterial] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [me, setMe] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [buying, setBuying] = useState(false);
  const [agreedPrice, setAgreedPrice] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const mRes = await fetch("/api/auth/me");
        if (mRes.ok) {
          const md = await mRes.json();
          setMe(md.profile?.id || null);
        }
      } catch {}
      if (!id) return;
      try {
        const res = await fetch(`/api/passit/materials/${id}`);
        const d = await res.json();
        if (!res.ok) { setError(d.error || "NOT_FOUND"); return; }
        setMaterial(d.material);
        const savedRes = await fetch("/api/passit/saved").then(r => r.ok ? r.json() : { saved: [] }).catch(() => ({ saved: [] }));
        setSaved((savedRes.saved || []).some((s: any) => s.materialId === id));
      } catch {
        setError("LOAD_ERROR");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  async function contact() {
    if (!material) return;
    const res = await fetch("/api/passit/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ materialId: material.id, toStudentId: material.ownerId }),
    });
    const d = await res.json();
    if (res.ok && d.conversation?.id) router.push(`/pass-it?tab=messages&c=${d.conversation.id}`);
  }

  async function toggleSave() {
    if (!material) return;
    const res = await fetch("/api/passit/saved", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ materialId: material.id }) });
    if (res.ok) { const d = await res.json(); setSaved(!!d.saved); }
  }

  async function buyNow() {
    if (!material) return;
    setBuying(true);
    setMsg(null);
    const body: any = { materialId: material.id };
    if (material.priceType === "NEGOTIABLE") {
      const p = Number(agreedPrice);
      if (!Number.isFinite(p) || p <= 0) { setMsg(t("invalidPrice") || "Invalid price"); setBuying(false); return; }
      body.agreedPriceDa = Math.round(p);
    }
    const res = await fetch("/api/passit/transactions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await res.json().catch(() => ({}));
    setBuying(false);
    if (!res.ok) {
      if (d.error === "ALREADY_EXISTS") { setMsg(t("pendingStatus")); return; }
      setMsg(d.error || "ERROR"); return;
    }
    setMsg(t("manualPaymentNote"));
    router.push("/dashboard/student");
  }

  return (
    <div className="passit-page page-bg min-h-screen is-ready">
      <SiteHeader />
      <main className="container-shell passit-main">
        <div className="mb-4">
          <Link href="/pass-it?tab=materials" className="auth-back">← {t("backToPassit")}</Link>
        </div>

        {loading ? (
          <div className="passit-panel passit-empty">...</div>
        ) : error || !material ? (
          <div className="passit-panel passit-empty">{error || "Not found."}</div>
        ) : (
          <div className="passit-panel">
            <div className="passit-detail-layout">
              <div>
                <div className="passit-card-top mb-3">
                  <span className="passit-tag passit-tag-price">{formatMaterialPrice(material)}</span>
                  <span className="text-xs text-[#6a7d76]">{material.materialType}</span>
                </div>
                <span className="passit-eyebrow"><span className="passit-eyebrow-dot" /> {lang === "ar" ? material.subject?.nameAr : material.subject?.nameFr}</span>
                <h1 className="passit-section-title mt-2">{material.title}</h1>
                <p className="text-sm text-[#5f726c] mt-2">{material.academicLevel} • {material.materialType}</p>

                <div className="mt-6">
                  <h2 className="passit-subtitle">Description</h2>
                  <p className="text-sm leading-7 text-[#4e655d] whitespace-pre-wrap">{material.description}</p>
                </div>

                {material.deliveryMethod && (
                  <div className="mt-4 passit-card-delivery">{t("delivery")}: <b>{material.deliveryMethod}</b></div>
                )}
                {material.contactInfo && (
                  <div className="mt-3 text-sm text-[#5a7068]">Contact: <b>{material.contactInfo}</b></div>
                )}

                {material.files?.length > 0 && (
                  <div className="mt-6">
                    <h2 className="passit-subtitle">Files</h2>
                    <div className="passit-detail-files">
                      {material.files.map((f: any) => (
                        <a key={f.id} href={f.url} target="_blank" rel="noreferrer" className="passit-detail-file">
                          {f.mimeType?.startsWith("image/") ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={f.url} alt={f.fileName} />
                          ) : (
                            <div className="passit-detail-file-pdf">PDF <span>{f.fileName}</span></div>
                          )}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <aside className="passit-detail-side">
                <div className="card p-5">
                  <div className="text-xs font-bold text-[#6a7d76] uppercase tracking-wide mb-3">{t("seller")}</div>
                  <div className="flex items-center gap-3">
                    <span className="passit-owner-avatar !w-12 !h-12 text-base">
                      {material.owner?.firstName?.[0]}{material.owner?.lastName?.[0]}
                    </span>
                    <div>
                      <div className="font-bold text-[#1f3e34]">{material.owner?.firstName} {material.owner?.lastName}</div>
                      <div className="text-xs text-[#6a7d76] mt-0.5">{material.owner?.institution}</div>
                      <div className="text-xs text-[#7a8a85]">{material.owner?.academicYear}</div>
                    </div>
                  </div>
                  <div className="divider" />
                  <div className="text-sm text-[#516761] mb-1">{t("price") || "Price"}</div>
                  <div className="text-lg font-extrabold text-[#1f5f4a] mb-4">{formatMaterialPrice(material)}</div>

                  {msg && <div className="alert alert-error mb-3 text-sm">{msg}</div>}

                  {me && me !== material.ownerId ? (
                    <div className="flex flex-col gap-2">
                      {material.priceType === "NEGOTIABLE" && (
                        <div>
                          <label className="label text-xs">{t("agreedPrice") || "Agreed price (DZD)"}</label>
                          <input className="input" type="number" min="0" value={agreedPrice} onChange={(e) => setAgreedPrice(e.target.value)} placeholder="DZD" />
                        </div>
                      )}
                      <button type="button" className="btn btn-primary w-full" disabled={buying} onClick={buyNow}>{buying ? "..." : (t("buyNow") || "Buy now")}</button>
                      <button type="button" className="btn btn-outline w-full" onClick={contact}>{t("contactSeller") || "Contact seller"}</button>
                      <button type="button" className="btn btn-outline w-full" onClick={toggleSave}>{saved ? "★ " + (t("saved") || "Saved") : "☆ " + (t("saveOffer") || "Save")}</button>
                    </div>
                  ) : me === material.ownerId ? (
                    <Link href="/pass-it?tab=sell" className="btn btn-outline w-full">{t("myOffers")}</Link>
                  ) : (
                    <Link href="/?next=%2Fpass-it&auth=1" className="btn btn-primary w-full">Sign in</Link>
                  )}

                  <p className="text-[11px] text-[#7a8a85] mt-4 leading-5">{t("manualPaymentNote")}</p>
                </div>
              </aside>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
