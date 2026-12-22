"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { useI18n } from "@/lib/i18n";
import { formatMaterialPrice, PASSIT_BADGE } from "@/lib/passit";

type Material = any;

export function MaterialDetail({ id }: { id: string }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [material, setMaterial] = useState<Material | null>(null);
  const [me, setMe] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [buying, setBuying] = useState(false);
  const [agreedPrice, setAgreedPrice] = useState("");

  useEffect(() => {
    Promise.all([
      fetch(`/api/passit/materials/${id}`).then((r) => r.json()).catch(() => ({})),
      fetch("/api/auth/me").then((r) => r.json()).catch(() => ({})),
      fetch("/api/passit/saved").then((r) => r.json()).catch(() => ({})),
    ]).then(([m, auth, s]) => {
      setMaterial(m.material || null);
      setMe(auth.user?.studentProfile?.id || null);
      setSaved((s.savedIds || []).includes(id));
      if (!m.material) setError("Material not found.");
    }).finally(() => setLoading(false));
  }, [id]);

  async function contact() {
    if (!material) return;
    const res = await fetch("/api/passit/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ materialId: material.id, message: `Hello, I'm interested in "${material.title}".` }),
    });
    if (res.ok) {
      router.push(`/pass-it?tab=messages&partner=${encodeURIComponent(material.ownerId)}`);
    } else {
      const d = await res.json().catch(() => ({}));
      setMsg(d.error === "OWN_MATERIAL" ? "This is your own material." : "Could not open conversation.");
    }
  }

  async function toggleSave() {
    const res = await fetch("/api/passit/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ materialId: id }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) setSaved(!!d.saved);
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
      if (d.error === "FREE_MATERIAL") { setMsg(t("freeNoCommission")); return; }
      setMsg(d.error || "ERROR"); return;
    }
    setMsg(t("confirmPurchase"));
    router.push("/dashboard/student");
  }

  return (
    <div className="passit-page page-bg min-h-screen is-ready">
      <SiteHeader />
      <main className="container-shell passit-main">
        <div className="mb-4">
          <Link href="/pass-it?tab=materials" className="auth-back">← Back to Pass It</Link>
        </div>

        {loading ? (
          <div className="passit-panel passit-empty">Loading...</div>
        ) : error || !material ? (
          <div className="passit-panel passit-empty">{error || "Not found."}</div>
        ) : (
          <div className="passit-panel">
            <div className="passit-detail-layout">
              <div>
                <div className="passit-card-top mb-3">
                  <span className={`passit-tag ${material.isFree ? "passit-tag-free" : "passit-tag-price"}`}>{formatMaterialPrice(material)}</span>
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
                  <div className="mt-4 passit-card-delivery">Delivery method: <b>{material.deliveryMethod}</b></div>
                )}
                {material.contactInfo && (
                  <div className="mt-3 text-sm text-[#5a7068]">Contact note: <b>{material.contactInfo}</b></div>
                )}

                {material.files?.length > 0 && (
                  <div className="mt-6">
                    <h2 className="passit-subtitle">Files / previews</h2>
                    <div className="passit-detail-files">
                      {material.files.map((f: any) => (
                        <a key={f.id} href={f.url} target="_blank" rel="noreferrer" className="passit-detail-file">
                          {f.mimeType?.startsWith("image/") ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={f.url} alt={f.fileName} />
                          ) : (
                            <div className="passit-detail-file-pdf">📄 <span>{f.fileName}</span></div>
                          )}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <aside className="passit-detail-side">
                <div className="card p-5">
                  <div className="text-xs font-bold text-[#6a7d76] uppercase tracking-wide mb-3">{material.isFree ? "Give It" : t("seller")}</div>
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
                      <button type="button" className="btn btn-primary w-full" onClick={contact}>
                        {material.isFree ? "Contact Donor" : "Contact Seller"}
                      </button>
                      <button type="button" className="btn btn-outline w-full" onClick={toggleSave}>
                        {saved ? "★ Saved" : "☆ Save offer"}
                      </button>
                    </div>
                  ) : me === material.ownerId ? (
                    <Link href="/pass-it?tab=sell" className="btn btn-outline w-full">Manage my offers</Link>
                  ) : (
                    <Link href="/?next=%2Fpass-it&auth=1" className="btn btn-primary w-full">Sign in to contact</Link>
                  )}

                  <p className="text-[11px] text-[#7a8a85] mt-4 leading-5">
                    {material.isFree
                      ? t("freeNoCommission")
                      : material.priceType === "NEGOTIABLE"
                      ? t("manualPaymentNote")
                      : t("manualPaymentNote")}
                  </p>
                </div>
              </aside>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
