"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { BookIntro } from "@/components/passit/BookIntro";
import { useI18n } from "@/lib/i18n";
import {
  PASSIT_BADGE,
  PASSIT_LEVELS,
  PASSIT_TYPES,
  MAX_FILES,
  MAX_FILE_BYTES,
  formatMaterialPrice,
} from "@/lib/passit";

type Subject = { id: string; slug: string; nameFr: string; nameAr: string };
type Material = {
  id: string;
  ownerId: string;
  title: string;
  subjectId: string;
  academicLevel: string;
  materialType: string;
  description: string;
  price: number | null;
  priceType?: string | null;
  isFree: boolean;
  deliveryMethod: string | null;
  contactInfo: string | null;
  status: string;
  createdAt: string;
  owner: { id: string; firstName: string; lastName: string; institution: string; academicYear: string; photoUrl?: string | null };
  subject: Subject;
  files: { id: string; url: string; fileName: string; mimeType: string }[];
  _count: { requests: number; savedBy?: number };
};
type WantRequest = {
  id: string;
  requesterId: string;
  title: string;
  subjectId: string;
  chapter: string | null;
  academicLevel: string;
  materialType: string;
  description: string;
  budget: number | null;
  contactPref: string | null;
  status: string;
  createdAt: string;
  requester: { id: string; firstName: string; lastName: string; institution: string; academicYear: string };
  subject: Subject;
};
type RequestItem = {
  id: string;
  status: string;
  message: string | null;
  createdAt: string;
  material: any;
  requester?: any;
};
type Conversation = {
  partnerId: string;
  partner: { id: string; firstName: string; lastName: string; institution?: string; photoUrl?: string | null };
  lastMessage: string;
  lastAt: string;
  material: { id: string; title: string; isFree: boolean } | null;
  wantRequest?: { id: string; title: string } | null;
  unread: boolean;
};
type MessageItem = {
  id: string;
  senderId: string;
  receiverId: string;
  body: string;
  materialId: string | null;
  wantRequestId?: string | null;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
  attachmentMime?: string | null;
  createdAt: string;
  material?: { id: string; title: string; isFree: boolean; price: number | null; priceType?: string | null } | null;
  wantRequest?: { id: string; title: string; budget: number | null } | null;
};

type Section = "home" | "materials" | "publish" | "requests" | "messages";
type ViewFilter = "all" | "buy" | "sell" | "give";

const EMPTY_FORM = {
  title: "",
  subjectId: "",
  academicLevel: "1 MASTER",
  materialType: "Summary / Revision sheets",
  description: "",
  priceType: "FIXED" as "FIXED" | "NEGOTIABLE",
  price: "",
  deliveryMethod: "",
  contactInfo: "",
};

const EMPTY_WANT = {
  title: "",
  subjectId: "",
  chapter: "",
  academicLevel: "1 MASTER",
  materialType: "Handwritten notes",
  description: "",
  budget: "",
  contactPref: "Platform messaging",
};

export function PassItExperience() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [intro, setIntro] = useState(false);
  const [ready, setReady] = useState(false);
  const [section, setSection] = useState<Section>("home");
  const [view, setView] = useState<ViewFilter>("all");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [myMaterials, setMyMaterials] = useState<Material[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [studentId, setStudentId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [fSubject, setFSubject] = useState("");
  const [fLevel, setFLevel] = useState("");
  const [fType, setFType] = useState("");
  const [fPriceType, setFPriceType] = useState("");
  const [fMaxPrice, setFMaxPrice] = useState("");
  const [publishMode, setPublishMode] = useState<"SELL" | "GIVE">("GIVE");
  const [editing, setEditing] = useState<Material | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Public Student Requests ("Can't find what you're looking for?")
  const [wants, setWants] = useState<WantRequest[]>([]);
  const [wantQ, setWantQ] = useState("");
  const [showWantForm, setShowWantForm] = useState(false);
  const [editingWant, setEditingWant] = useState<WantRequest | null>(null);
  const [wantForm, setWantForm] = useState(EMPTY_WANT);

  // Direct material requests
  const [incoming, setIncoming] = useState<RequestItem[]>([]);
  const [outgoing, setOutgoing] = useState<RequestItem[]>([]);

  // Messages & notifications
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activePartner, setActivePartner] = useState<string | null>(null);
  const [activeWantContext, setActiveWantContext] = useState<string | null>(null);
  const [activeMaterialContext, setActiveMaterialContext] = useState<string | null>(null);
  const [partnerInfo, setPartnerInfo] = useState<Conversation["partner"] | null>(null);
  const [thread, setThread] = useState<MessageItem[]>([]);
  const [reply, setReply] = useState("");
  const [replyFile, setReplyFile] = useState<File | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 4200);
  }, []);

  const loadMaterials = useCallback(async () => {
    setLoadingList(true);
    try {
      const params = new URLSearchParams();
      if (view === "buy") params.set("view", "buy");
      if (view === "give") params.set("view", "give");
      if (q.trim()) params.set("q", q.trim());
      if (fSubject) params.set("subject", fSubject);
      if (fLevel) params.set("level", fLevel);
      if (fType) params.set("type", fType);
      if (fPriceType) params.set("priceType", fPriceType);
      if (fMaxPrice.trim()) params.set("maxPrice", fMaxPrice.trim());
      const res = await fetch(`/api/passit/materials?${params}`).then((r) => r.json()).catch(() => ({}));
      setMaterials(res.materials || []);
    } finally {
      setLoadingList(false);
    }
  }, [view, q, fSubject, fLevel, fType, fPriceType, fMaxPrice]);

  const loadMine = useCallback(async () => {
    const res = await fetch("/api/passit/materials?mine=true").then((r) => r.json()).catch(() => ({}));
    setMyMaterials(res.materials || []);
  }, []);

  const loadSaved = useCallback(async () => {
    const res = await fetch("/api/passit/saved").then((r) => r.json()).catch(() => ({}));
    setSavedIds(res.savedIds || []);
  }, []);

  const loadWants = useCallback(async () => {
    const params = new URLSearchParams();
    if (wantQ.trim()) params.set("q", wantQ.trim());
    const res = await fetch(`/api/passit/wants?${params}`).then((r) => r.json()).catch(() => ({}));
    setWants(res.wants || []);
  }, [wantQ]);

  const loadRequests = useCallback(async () => {
    const res = await fetch("/api/passit/requests").then((r) => r.json()).catch(() => ({}));
    setIncoming(res.incoming || []);
    setOutgoing(res.outgoing || []);
  }, []);

  const loadConversations = useCallback(async () => {
    const res = await fetch("/api/passit/messages").then((r) => r.json()).catch(() => ({}));
    setConversations(res.conversations || []);
    setUnreadCount(res.unreadCount || 0);
  }, []);

  const loadThread = useCallback(async (partnerId: string) => {
    setActivePartner(partnerId);
    const res = await fetch(`/api/passit/messages?with=${encodeURIComponent(partnerId)}`)
      .then((r) => r.json())
      .catch(() => ({}));
    setThread(res.messages || []);
    setPartnerInfo(res.partner || null);
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const tab = sp.get("tab");
    const partner = sp.get("partner");
    const forceIntro = sp.get("intro") === "1";
    let playIntro = forceIntro;
    try {
      if (sessionStorage.getItem("passit_play_intro") === "1") {
        playIntro = true;
        sessionStorage.removeItem("passit_play_intro");
      }
      const seen = sessionStorage.getItem("passit_intro_seen") === "1";
      // Play on explicit Open Pass It entrance, or on first-ever entrance.
      // Skip when deep-linking directly to a specific tab/conversation.
      if (playIntro || (!seen && !tab && !partner)) {
        setIntro(true);
      } else {
        sessionStorage.setItem("passit_intro_seen", "1");
      }
    } catch {
      if (playIntro) setIntro(true);
    }

    if (tab === "buy") { setSection("materials"); setView("buy"); }
    else if (tab === "give") { setSection("materials"); setView("give"); }
    else if (tab === "sell") { setSection("materials"); setView("sell"); }
    else if (tab === "materials") { setSection("materials"); setView("all"); }
    else if (tab === "requests") { setSection("requests"); }
    else if (tab === "messages") { setSection("messages"); }
    else if (tab === "publish-sell") { setSection("publish"); setPublishMode("SELL"); }
    else if (tab === "publish-give") { setSection("publish"); setPublishMode("GIVE"); }

    setReady(true);
    fetch("/api/subjects").then((r) => r.json()).then((d) => setSubjects(d.subjects || [])).catch(() => {});
    fetch("/api/auth/me").then((r) => r.json()).then((d) => {
      const role = d.user?.role;
      const sid = d.user?.studentProfile?.id || null;
      if (role !== "STUDENT" || !sid) {
        const next = encodeURIComponent(window.location.pathname + window.location.search);
        router.replace(`/?next=${next}&auth=1`);
        return;
      }
      setStudentId(sid);
      loadSaved();
      if (partner) {
        setSection("messages");
        loadThread(partner);
      }
    }).catch(() => {
      router.replace("/?next=%2Fpass-it&auth=1");
    });
    loadMaterials();
    loadMine();
    loadWants();
    loadRequests();
    loadConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!intro && ready) loadMaterials();
  }, [intro, ready, loadMaterials]);

  useEffect(() => {
    if (ready) loadWants();
  }, [ready, loadWants]);

  function go(next: Section, viewFilter?: ViewFilter) {
    if (viewFilter) setView(viewFilter);
    setSection(next);
    if (next === "materials") loadMaterials();
    if (next === "requests") { loadWants(); loadRequests(); }
    if (next === "messages") loadConversations();
    if (next === "publish") loadMine();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openPublish(mode: "SELL" | "GIVE", material?: Material) {
    if (!studentId) {
      notify("Sign in as a student to publish materials.");
      return;
    }
    setPublishMode(material ? (material.isFree ? "GIVE" : "SELL") : mode);
    setEditing(material || null);
    setForm(
      material
        ? {
            title: material.title,
            subjectId: material.subjectId,
            academicLevel: material.academicLevel,
            materialType: material.materialType,
            description: material.description,
            priceType: material.priceType === "NEGOTIABLE" ? "NEGOTIABLE" : "FIXED",
            price: material.price != null ? String(material.price) : "",
            deliveryMethod: material.deliveryMethod || "",
            contactInfo: material.contactInfo || "",
          }
        : { ...EMPTY_FORM, subjectId: subjects[0]?.id || "" }
    );
    setFiles([]);
    go("publish");
  }

  async function submitPublish(e: React.FormEvent) {
    e.preventDefault();
    if (!studentId) return;
    setBusy(true);
    try {
      const fd = new FormData();
      const isFree = publishMode === "GIVE";
      fd.append("title", form.title.trim());
      fd.append("subjectId", form.subjectId);
      fd.append("academicLevel", form.academicLevel);
      fd.append("materialType", form.materialType);
      fd.append("description", form.description.trim());
      fd.append("isFree", String(isFree));
      fd.append("priceType", isFree ? "FREE" : form.priceType);
      if (!isFree) {
        if (form.price.trim()) fd.append("price", form.price.trim());
        else if (form.priceType === "FIXED") fd.append("price", "0");
      }
      if (form.deliveryMethod.trim()) fd.append("deliveryMethod", form.deliveryMethod.trim());
      if (form.contactInfo.trim()) fd.append("contactInfo", form.contactInfo.trim());
      files.forEach((f) => fd.append("files", f));

      const url = editing ? `/api/passit/materials/${editing.id}` : "/api/passit/materials";
      const res = await fetch(url, { method: editing ? "PATCH" : "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        const map: Record<string, string> = {
          MISSING_FIELDS: "Please complete all required fields.",
          INVALID_PRICE: "Please enter a valid price.",
          INVALID_FILE: "Use PDF or image files only.",
          FILE_TOO_LARGE: "Each file must be under 2 MB.",
          TOO_MANY_FILES: "You can attach up to 3 files.",
        };
        notify(map[data.error] || "Something went wrong. Please try again.");
        return;
      }
      notify(isFree ? "Your donation is now live. Thank you for sharing!" : "Your offer has been published.");
      setEditing(null);
      setForm(EMPTY_FORM);
      setFiles([]);
      loadMaterials();
      loadMine();
      go("materials", isFree ? "give" : "buy");
    } catch {
      notify("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleSave(materialId: string) {
    if (!studentId) {
      notify("Sign in as a student to save offers.");
      return;
    }
    const res = await fetch("/api/passit/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ materialId }),
    });
    const data = await res.json();
    if (res.ok) {
      setSavedIds((prev) => (data.saved ? [...new Set([...prev, materialId])] : prev.filter((id) => id !== materialId)));
      notify(data.saved ? "Saved to your bookmarks." : "Removed from saved offers.");
    }
  }

  async function changeStatus(material: Material, status: "ACTIVE" | "PAUSED") {
    const fd = new FormData();
    fd.append("status", status);
    const res = await fetch(`/api/passit/materials/${material.id}`, { method: "PATCH", body: fd });
    if (res.ok) {
      notify(status === "PAUSED" ? "Paused." : "Active again.");
      loadMine();
      loadMaterials();
    }
  }

  async function removeMaterial(material: Material) {
    if (!window.confirm("Remove this material?")) return;
    const res = await fetch(`/api/passit/materials/${material.id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Material removed.");
      loadMine();
      loadMaterials();
    }
  }

  async function requestMaterial(material: Material) {
    if (!studentId) {
      notify("Sign in as a student to contact the owner.");
      return;
    }
    const res = await fetch("/api/passit/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ materialId: material.id }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error === "OWN_MATERIAL" ? "This is your own material." : "Could not send the request.");
      return;
    }
    setActiveMaterialContext(material.id);
    setActiveWantContext(null);
    notify("Request sent. You can now message the owner directly.");
    loadRequests();
    loadConversations();
    await loadThread(material.ownerId);
    setSection("messages");
  }

  async function submitWant(e: React.FormEvent) {
    e.preventDefault();
    if (!studentId) {
      notify("Sign in as a student to publish a request.");
      return;
    }
    setBusy(true);
    try {
      const payload = {
        ...wantForm,
        budget: wantForm.budget.trim() === "" ? null : wantForm.budget.trim(),
      };
      const url = editingWant ? `/api/passit/wants/${editingWant.id}` : "/api/passit/wants";
      const res = await fetch(url, {
        method: editingWant ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        notify("Please complete all required fields.");
        return;
      }
      notify(editingWant ? "Request updated." : "Your request is now live in Student Requests.");
      setShowWantForm(false);
      setEditingWant(null);
      setWantForm({ ...EMPTY_WANT, subjectId: subjects[0]?.id || "" });
      loadWants();
    } finally {
      setBusy(false);
    }
  }

  async function markWantFulfilled(want: WantRequest) {
    const res = await fetch(`/api/passit/wants/${want.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: want.status === "FULFILLED" ? "ACTIVE" : "FULFILLED" }),
    });
    if (res.ok) {
      notify(want.status === "FULFILLED" ? "Request reopened." : "Request marked as fulfilled.");
      loadWants();
    }
  }

  async function removeWant(want: WantRequest) {
    if (!window.confirm("Delete this request?")) return;
    const res = await fetch(`/api/passit/wants/${want.id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Request deleted.");
      loadWants();
    }
  }

  async function respondIHaveThis(want: WantRequest) {
    if (!studentId) {
      notify("Sign in as a student to reply.");
      return;
    }
    if (want.requesterId === studentId) {
      notify("This is your own request.");
      return;
    }
    await fetch("/api/passit/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        receiverId: want.requesterId,
        wantRequestId: want.id,
        body: `Hi ${want.requester.firstName}, I have the material you requested: "${want.title}". Let's discuss details and exchange!`,
      }),
    });
    setActiveWantContext(want.id);
    setActiveMaterialContext(null);
    await loadThread(want.requesterId);
    setSection("messages");
    notify("Conversation opened with the student.");
  }

  async function decideRequest(item: RequestItem, status: "ACCEPTED" | "DECLINED") {
    const res = await fetch("/api/passit/requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, status }),
    });
    if (res.ok) {
      notify(status === "ACCEPTED" ? "Request accepted." : "Request declined.");
      loadRequests();
    }
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!activePartner || (!reply.trim() && !replyFile)) return;
    let res: Response;
    if (replyFile) {
      const fd = new FormData();
      fd.append("receiverId", activePartner);
      fd.append("body", reply.trim());
      if (activeMaterialContext) fd.append("materialId", activeMaterialContext);
      if (activeWantContext) fd.append("wantRequestId", activeWantContext);
      fd.append("attachment", replyFile);
      res = await fetch("/api/passit/messages", { method: "POST", body: fd });
    } else {
      res = await fetch("/api/passit/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          receiverId: activePartner,
          body: reply.trim(),
          materialId: activeMaterialContext,
          wantRequestId: activeWantContext,
        }),
      });
    }
    if (res.ok) {
      setReply("");
      setReplyFile(null);
      loadThread(activePartner);
    } else {
      notify("Could not send message. Check file type/size (max 2 MB).");
    }
  }

  const shownMaterials = useMemo(() => {
    if (view === "sell") return myMaterials.filter((m) => !m.isFree);
    if (section === "publish" && view === "give") return myMaterials.filter((m) => m.isFree);
    return materials;
  }, [section, view, myMaterials, materials]);

  const navItems: { key: Section; label: string; viewFilter?: ViewFilter; badge?: number }[] = [
    { key: "materials", label: "All Materials", viewFilter: "all" },
    { key: "materials", label: "Buy It", viewFilter: "buy" },
    { key: "materials", label: "Sell It", viewFilter: "sell" },
    { key: "materials", label: "Give It", viewFilter: "give" },
    { key: "requests", label: "Student Requests" },
    { key: "messages", label: "My Messages", badge: unreadCount },
  ];

  if (intro) return <BookIntro onDone={() => setIntro(false)} />;

  return (
    <div className={`passit-page page-bg min-h-screen ${ready ? "is-ready" : ""}`}>
      <SiteHeader />
      <main className="container-shell passit-main">
        {/* Brand header */}
        <div className="passit-topbar">
          <div className="passit-brand">
            <span className="passit-brand-mark">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M12 6.5C9.8 5 6.5 4.6 3 5.2v13c3.5-.6 6.8-.2 9 1.3 2.2-1.5 5.5-1.9 9-1.3v-13c-3.5-.6-6.8-.2-9 1.3Z" />
                <path d="M12 6.5v13" />
              </svg>
            </span>
            <div>
              <div className="passit-brand-title">Pass It</div>
              <div className="passit-brand-sub">Knowledge Is Better When Shared</div>
            </div>
          </div>
          <div className="passit-topbar-actions">
            <button
              type="button"
              className="passit-replay"
              onClick={() => {
                try { sessionStorage.removeItem("passit_intro_seen"); } catch {}
                setIntro(true);
              }}
            >
              ↺ Replay opening
            </button>
            <Link href="/dashboard/student" className="btn btn-outline !py-2 !px-4 text-sm">{t("dashboard")}</Link>
          </div>
        </div>

        {/* Main navigation */}
        <nav className="passit-nav" aria-label="Pass It sections">
          <button type="button" className={`passit-nav-btn ${section === "home" ? "is-active" : ""}`} onClick={() => go("home")}>
            ✦ Introduction
          </button>
          {navItems.map((item, i) => {
            const active = section === item.key && (!item.viewFilter || view === item.viewFilter);
            return (
              <button key={`${item.key}-${i}`} type="button" className={`passit-nav-btn ${active ? "is-active" : ""}`} onClick={() => go(item.key, item.viewFilter)}>
                {item.label}
                {item.badge ? <span className="passit-nav-badge">{item.badge}</span> : null}
              </button>
            );
          })}
        </nav>

        {toast && <div className="passit-toast">{toast}</div>}

        {/* HOME: intro + three services */}
        {section === "home" && (
          <>
            <section className="passit-intro-section">
              <div className="passit-intro-copy">
                <span className="passit-eyebrow"><span className="passit-eyebrow-dot" /> A community of sharing</span>
                <h1 className="passit-headline">Knowledge Is Better When Shared.</h1>
                <p className="passit-paragraph">
                  Every student has something valuable to share. A lesson, a summary, a notebook, or an explanation that could help someone else.
                </p>
                <p className="passit-paragraph">
                  Pass It is a place where students exchange knowledge, share educational materials, and help each other succeed.
                </p>
                <p className="passit-paragraph">
                  Because learning isn&apos;t only about receiving knowledge. It&apos;s also about passing it on.
                </p>
                <div className="passit-quote">
                  <span className="passit-quote-line" />
                  One student&apos;s notes could be another student&apos;s breakthrough.
                </div>
              </div>
              <div className="passit-transfer" aria-hidden="true">
                <div className="passit-transfer-orbit" />
                <div className="passit-transfer-node passit-transfer-node-a">
                  <span className="passit-float-page passit-float-page-1" />
                  <span className="passit-float-page passit-float-page-2" />
                  <span className="passit-node-label">Student</span>
                </div>
                <div className="passit-transfer-path">
                  <span className="passit-transfer-spark" />
                </div>
                <div className="passit-transfer-node passit-transfer-node-b">
                  <span className="passit-float-page passit-float-page-3" />
                  <span className="passit-node-label">Student</span>
                </div>
              </div>
            </section>

            <section className="passit-services">
              <button type="button" className="passit-service-card passit-service-buy" onClick={() => go("materials", "buy")}>
                <span className="passit-service-icon">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <path d="M4 5h16l1 4H3l1-4Z" />
                    <path d="M4 9v10h16V9" />
                    <path d="M9 13h6" />
                  </svg>
                </span>
                <span className="passit-service-kicker">BUY IT</span>
                <h2>Find What You Need.</h2>
                <p>Discover lessons, summaries, handwritten notes, and notebooks shared by fellow students. Find the material you need and connect directly with its owner.</p>
                <span className="passit-service-cta">Explore Materials <span>→</span></span>
              </button>

              <button type="button" className="passit-service-card passit-service-sell" onClick={() => openPublish("SELL")}>
                <span className="passit-service-icon">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <path d="M12 3 20 7l-8 4-8-4 8-4Z" />
                    <path d="M4 11l8 4 8-4" />
                    <path d="M4 15l8 4 8-4" />
                  </svg>
                </span>
                <span className="passit-service-kicker">SELL IT</span>
                <h2>Share Your Work. Earn From It.</h2>
                <p>Turn your notes, summaries, and lessons into something valuable. Publish your materials, set your price, and help other students learn.</p>
                <span className="passit-service-cta">Start Selling <span>→</span></span>
              </button>

              <button type="button" className="passit-service-card passit-service-give" onClick={() => openPublish("GIVE")}>
                <span className="passit-service-ribbon">{PASSIT_BADGE}</span>
                <span className="passit-service-icon">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <path d="M12 21s-7-4.4-9-8.4C1.3 9.6 3 6 6.4 6c2 0 3.4 1.1 4.6 2.7C12.2 7.1 13.6 6 15.6 6 19 6 20.7 9.6 21 12.6c-2 4-9 8.4-9 8.4Z" />
                  </svg>
                </span>
                <span className="passit-service-kicker">GIVE IT</span>
                <h2>Give Knowledge. Make a Difference.</h2>
                <p>Not everything valuable needs a price. Share your lessons, summaries, and notebooks with students who need them. Your knowledge could make someone&apos;s academic journey easier.</p>
                <span className="passit-service-cta">Share for Free <span>→</span></span>
              </button>
            </section>
          </>
        )}

        {/* MARKETPLACE */}
        {section === "materials" && (
          <section className="passit-panel">
            <div className="passit-panel-head">
              <div>
                <span className="passit-eyebrow"><span className="passit-eyebrow-dot" /> Pass It Marketplace</span>
                <h2 className="passit-section-title">
                  {view === "give" ? "Give It — Free Donations" : view === "buy" ? "Buy It — Explore Materials" : view === "sell" ? "Sell It — Your Listings" : "All Materials"}
                </h2>
              </div>
              <div className="passit-panel-actions flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-outline !py-2.5 !px-4 text-sm"
                  onClick={() => {
                    setShowWantForm(true);
                    setEditingWant(null);
                    setWantForm({ ...EMPTY_WANT, subjectId: subjects[0]?.id || "" });
                    go("requests");
                  }}
                >
                  Can&apos;t find it? Request
                </button>
                <button type="button" className="btn btn-primary !py-2.5 !px-4 text-sm" onClick={() => openPublish(view === "buy" || view === "sell" ? "SELL" : "GIVE")}>
                  {view === "buy" || view === "sell" ? "+ Sell Your Materials" : "+ Share for Free"}
                </button>
              </div>
            </div>

            {view === "give" && (
              <div className="passit-give-banner">
                <strong>{PASSIT_BADGE}</strong>
                <span>Every donation below is shared freely by a student. No price, no payment — just knowledge passed on.</span>
              </div>
            )}
            {view === "sell" && (
              <div className="passit-give-banner passit-sell-banner">
                <strong>Your published offers</strong>
                <span>Manage, edit, pause, or remove your listings at any time.</span>
              </div>
            )}

            {view !== "sell" && (
              <div className="passit-filters-wrap">
                <div className="passit-filters">
                  <input className="input" type="search" placeholder="Search subject, module, lesson, or keyword..." value={q} onChange={(e) => setQ(e.target.value)} />
                  <select className="input" value={fSubject} onChange={(e) => setFSubject(e.target.value)}>
                    <option value="">All subjects</option>
                    {subjects.map((s) => <option key={s.id} value={s.id}>{lang === "ar" ? s.nameAr : s.nameFr}</option>)}
                  </select>
                  <select className="input" value={fLevel} onChange={(e) => setFLevel(e.target.value)}>
                    <option value="">All levels</option>
                    {PASSIT_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                  <select className="input" value={fType} onChange={(e) => setFType(e.target.value)}>
                    <option value="">All types</option>
                    {PASSIT_TYPES.map((ty) => <option key={ty} value={ty}>{ty}</option>)}
                  </select>
                </div>
                {view !== "give" && (
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <select className="input !w-auto min-w-[160px] text-sm" value={fPriceType} onChange={(e) => setFPriceType(e.target.value)}>
                      <option value="">All pricing types</option>
                      <option value="FIXED">Fixed price</option>
                      <option value="NEGOTIABLE">Negotiable price</option>
                      <option value="FREE">Free donation</option>
                    </select>
                    <input
                      className="input !w-auto max-w-[160px] text-sm"
                      type="number"
                      min={0}
                      placeholder="Max price (DA)"
                      value={fMaxPrice}
                      onChange={(e) => setFMaxPrice(e.target.value)}
                    />
                    {(q || fSubject || fLevel || fType || fPriceType || fMaxPrice) && (
                      <button
                        type="button"
                        className="btn btn-ghost text-sm"
                        onClick={() => { setQ(""); setFSubject(""); setFLevel(""); setFType(""); setFPriceType(""); setFMaxPrice(""); }}
                      >
                        Reset filters
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="passit-grid">
              {loadingList && view !== "sell" ? (
                <div className="passit-empty">Loading materials...</div>
              ) : shownMaterials.length === 0 ? (
                <div className="passit-empty">
                  <p>No materials here yet. Be the first to share something valuable.</p>
                  <button
                    type="button"
                    className="btn btn-outline !py-2 !px-4 text-sm mt-3"
                    onClick={() => {
                      setShowWantForm(true);
                      setEditingWant(null);
                      setWantForm({ ...EMPTY_WANT, subjectId: subjects[0]?.id || "" });
                      go("requests");
                    }}
                  >
                    Can&apos;t find what you&apos;re looking for? Publish a Request.
                  </button>
                </div>
              ) : (
                shownMaterials.map((m) => {
                  const isOwner = m.ownerId === studentId;
                  const isSaved = savedIds.includes(m.id);
                  const previewImg = m.files.find((f) => f.mimeType.startsWith("image/"));
                  return (
                    <article key={m.id} className={`passit-card ${m.isFree ? "passit-card-free" : ""} ${m.status !== "ACTIVE" ? "is-paused" : ""}`}>
                      {previewImg && (
                        <Link href={`/pass-it/${m.id}`} className="passit-card-thumb">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={previewImg.url} alt={m.title} />
                        </Link>
                      )}
                      <div className="passit-card-top">
                        <span className={`passit-tag ${m.isFree ? "passit-tag-free" : "passit-tag-price"}`}>
                          {formatMaterialPrice(m)}
                        </span>
                        {m.status !== "ACTIVE" && <span className="passit-status">{m.status}</span>}
                        {!isOwner && (
                          <button
                            type="button"
                            className={`passit-save-btn ${isSaved ? "is-saved" : ""}`}
                            onClick={() => toggleSave(m.id)}
                            title={isSaved ? "Remove bookmark" : "Save offer"}
                            aria-label="Bookmark offer"
                          >
                            {isSaved ? "★" : "☆"}
                          </button>
                        )}
                      </div>
                      <Link href={`/pass-it/${m.id}`} className="hover:underline">
                        <h3 className="passit-card-title">{m.title}</h3>
                      </Link>
                      <div className="passit-card-meta">
                        <span>{lang === "ar" ? m.subject.nameAr : m.subject.nameFr}</span>
                        <span>•</span>
                        <span>{m.academicLevel}</span>
                        <span>•</span>
                        <span>{m.materialType}</span>
                      </div>
                      <p className="passit-card-desc line-clamp-3">{m.description}</p>
                      {m.deliveryMethod && <div className="passit-card-delivery">Delivery: <b>{m.deliveryMethod}</b></div>}
                      {m.files.length > 0 && (
                        <div className="passit-card-files">
                          {m.files.map((f) => (
                            <a key={f.id} href={f.url} target="_blank" rel="noreferrer" className="passit-file-chip">
                              {f.mimeType.startsWith("image/") ? "🖼" : "📄"} {f.fileName}
                            </a>
                          ))}
                        </div>
                      )}
                      <div className="passit-card-foot">
                        <div className="passit-owner">
                          <span className="passit-owner-avatar">
                            {m.owner.firstName?.[0]}{m.owner.lastName?.[0]}
                          </span>
                          <span>{m.owner.firstName} {m.owner.lastName}</span>
                        </div>
                        {isOwner ? (
                          <div className="passit-owner-actions">
                            <button type="button" onClick={() => openPublish(m.isFree ? "GIVE" : "SELL", m)}>Edit</button>
                            <button type="button" onClick={() => changeStatus(m, m.status === "PAUSED" ? "ACTIVE" : "PAUSED")}>
                              {m.status === "PAUSED" ? "Resume" : "Pause"}
                            </button>
                            <button type="button" className="is-danger" onClick={() => removeMaterial(m)}>Remove</button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <Link href={`/pass-it/${m.id}`} className="passit-detail-link">Details</Link>
                            <button type="button" className="passit-contact-btn" onClick={() => requestMaterial(m)}>
                              {m.isFree ? "Contact Donor →" : "Contact →"}
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        )}

        {/* PUBLISH / DONATE */}
        {section === "publish" && (
          <section className="passit-panel passit-publish-panel">
            <div className="passit-panel-head">
              <div>
                <span className="passit-eyebrow"><span className="passit-eyebrow-dot" /> {editing ? "Edit material" : publishMode === "GIVE" ? "Give It" : "Sell It"}</span>
                <h2 className="passit-section-title">
                  {editing ? "Update your material" : publishMode === "GIVE" ? "Give Knowledge. Make a Difference." : "Share Your Work. Earn From It."}
                </h2>
              </div>
              <div className="passit-mode-switch">
                <button type="button" className={publishMode === "GIVE" ? "is-active" : ""} onClick={() => { setPublishMode("GIVE"); if (editing && !editing.isFree) setEditing(null); }}>Give It</button>
                <button type="button" className={publishMode === "SELL" ? "is-active" : ""} onClick={() => { setPublishMode("SELL"); if (editing && editing.isFree) setEditing(null); }}>Sell It</button>
              </div>
            </div>

            {publishMode === "GIVE" && (
              <div className="passit-give-banner">
                <strong>{PASSIT_BADGE}</strong>
                <span>Donations are completely free. There is no price field and no payment.</span>
              </div>
            )}

            {!studentId ? (
              <div className="passit-empty">
                You need a student account to publish materials. <Link href="/" className="underline font-bold">Sign in →</Link>
              </div>
            ) : (
              <form onSubmit={submitPublish} className="passit-form">
                <div className="passit-form-two">
                  <div>
                    <label className="label">Material title</label>
                    <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                  </div>
                  <div>
                    <label className="label">Subject / module</label>
                    <select className="input" value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} required>
                      <option value="">Select a subject</option>
                      {subjects.map((s) => <option key={s.id} value={s.id}>{lang === "ar" ? s.nameAr : s.nameFr}</option>)}
                    </select>
                  </div>
                </div>
                <div className="passit-form-two">
                  <div>
                    <label className="label">Academic level</label>
                    <select className="input" value={form.academicLevel} onChange={(e) => setForm({ ...form, academicLevel: e.target.value })} required>
                      <option value="">Select a level</option>
                      {PASSIT_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Material type</label>
                    <select className="input" value={form.materialType} onChange={(e) => setForm({ ...form, materialType: e.target.value })} required>
                      <option value="">Select a type</option>
                      {PASSIT_TYPES.map((ty) => <option key={ty} value={ty}>{ty}</option>)}
                    </select>
                  </div>
                </div>

                {publishMode === "SELL" && (
                  <div className="passit-pricing-box">
                    <label className="label">Pricing option</label>
                    <div className="passit-form-two mt-1">
                      <label className={`passit-price-option ${form.priceType === "FIXED" ? "is-selected" : ""}`}>
                        <input
                          type="radio"
                          name="priceType"
                          checked={form.priceType === "FIXED"}
                          onChange={() => setForm({ ...form, priceType: "FIXED" })}
                        />
                        <span>
                          <b>Option A — Fixed Price</b>
                          <small>Set a specific price buyers see directly.</small>
                        </span>
                      </label>
                      <label className={`passit-price-option ${form.priceType === "NEGOTIABLE" ? "is-selected" : ""}`}>
                        <input
                          type="radio"
                          name="priceType"
                          checked={form.priceType === "NEGOTIABLE"}
                          onChange={() => setForm({ ...form, priceType: "NEGOTIABLE" })}
                        />
                        <span>
                          <b>Option B — Negotiable Price</b>
                          <small>Buyers message you to discuss the price.</small>
                        </span>
                      </label>
                    </div>
                    <div className="mt-3 max-w-xs">
                      <label className="label">
                        {form.priceType === "FIXED" ? "Price (DA)" : "Suggested starting price (DA, optional)"}
                      </label>
                      <input
                        className="input"
                        type="number"
                        min={0}
                        value={form.price}
                        onChange={(e) => setForm({ ...form, price: e.target.value })}
                        required={form.priceType === "FIXED"}
                        placeholder={form.priceType === "NEGOTIABLE" ? "Leave empty for negotiable" : "e.g. 300"}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="label">Description</label>
                  <textarea className="input min-h-28" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
                </div>
                <div>
                  <label className="label">Upload images or PDF files <span className="text-[#7a8a85] font-normal">(max {MAX_FILES}, 2 MB each)</span></label>
                  <input
                    className="input"
                    type="file"
                    multiple
                    accept=".pdf,image/*"
                    onChange={(e) => {
                      const picked = Array.from(e.target.files || []).filter((f) => f.size <= MAX_FILE_BYTES).slice(0, MAX_FILES);
                      setFiles(picked);
                    }}
                  />
                  {files.length > 0 && <div className="passit-card-files mt-2">{files.map((f) => <span key={f.name} className="passit-file-chip">📎 {f.name}</span>)}</div>}
                </div>
                <div className="passit-form-two">
                  <div>
                    <label className="label">Delivery method {publishMode === "GIVE" ? "(for physical materials)" : ""}</label>
                    <input className="input" placeholder="e.g. Campus handover, PDF sent by message" value={form.deliveryMethod} onChange={(e) => setForm({ ...form, deliveryMethod: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Contact note <span className="text-[#7a8a85] font-normal">(optional — students message you inside Pass It)</span></label>
                    <input className="input" value={form.contactInfo} onChange={(e) => setForm({ ...form, contactInfo: e.target.value })} />
                  </div>
                </div>
                <div className="passit-form-actions">
                  <button type="submit" className="btn btn-primary auth-submit" disabled={busy}>
                    <span>{busy ? "Publishing..." : editing ? "Save changes" : publishMode === "GIVE" ? "Share for Free" : "Publish Offer"}</span>
                  </button>
                  <button type="button" className="btn btn-outline" onClick={() => go("materials", publishMode === "GIVE" ? "give" : "buy")}>Cancel</button>
                </div>
              </form>
            )}

            {studentId && myMaterials.length > 0 && (
              <div className="passit-mine">
                <h3>Your Materials ({myMaterials.length})</h3>
                <div className="passit-mine-list">
                  {myMaterials.map((m) => (
                    <div key={m.id} className="passit-mine-row">
                      <span className={`passit-tag ${m.isFree ? "passit-tag-free" : "passit-tag-price"}`}>{formatMaterialPrice(m)}</span>
                      <b>{m.title}</b>
                      <span className="passit-mine-status">{m.status}</span>
                      <button type="button" onClick={() => openPublish(m.isFree ? "GIVE" : "SELL", m)}>Edit</button>
                      <button type="button" onClick={() => changeStatus(m, m.status === "PAUSED" ? "ACTIVE" : "PAUSED")}>{m.status === "PAUSED" ? "Resume" : "Pause"}</button>
                      <button type="button" className="is-danger" onClick={() => removeMaterial(m)}>Remove</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* STUDENT REQUESTS */}
        {section === "requests" && (
          <section className="passit-panel">
            <div className="passit-panel-head">
              <div>
                <span className="passit-eyebrow"><span className="passit-eyebrow-dot" /> Student Requests</span>
                <h2 className="passit-section-title">Can&apos;t find what you&apos;re looking for?</h2>
              </div>
              <button
                type="button"
                className="btn btn-primary !py-2.5 !px-4 text-sm"
                onClick={() => {
                  if (!studentId) { notify("Sign in as a student to publish a request."); return; }
                  setEditingWant(null);
                  setWantForm({ ...EMPTY_WANT, subjectId: subjects[0]?.id || "" });
                  setShowWantForm((v) => !v);
                }}
              >
                {showWantForm ? "Close form" : "Publish a Request"}
              </button>
            </div>

            {showWantForm && (
              <form onSubmit={submitWant} className="passit-want-form mb-8">
                <h3 className="passit-subtitle">{editingWant ? "Edit your request" : "Publish a Material Request"}</h3>
                <div className="passit-form-two">
                  <div>
                    <label className="label">Request title</label>
                    <input className="input" placeholder="e.g. Complete Analyse 1 lecture notes" value={wantForm.title} onChange={(e) => setWantForm({ ...wantForm, title: e.target.value })} required />
                  </div>
                  <div>
                    <label className="label">Subject / module</label>
                    <select className="input" value={wantForm.subjectId} onChange={(e) => setWantForm({ ...wantForm, subjectId: e.target.value })} required>
                      <option value="">Select a subject</option>
                      {subjects.map((s) => <option key={s.id} value={s.id}>{lang === "ar" ? s.nameAr : s.nameFr}</option>)}
                    </select>
                  </div>
                </div>
                <div className="passit-form-three">
                  <div>
                    <label className="label">Lesson or chapter (optional)</label>
                    <input className="input" placeholder="e.g. Chapter 3: Integrals" value={wantForm.chapter} onChange={(e) => setWantForm({ ...wantForm, chapter: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Academic level</label>
                    <select className="input" value={wantForm.academicLevel} onChange={(e) => setWantForm({ ...wantForm, academicLevel: e.target.value })} required>
                      {PASSIT_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Material type needed</label>
                    <select className="input" value={wantForm.materialType} onChange={(e) => setWantForm({ ...wantForm, materialType: e.target.value })} required>
                      {PASSIT_TYPES.map((ty) => <option key={ty} value={ty}>{ty}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="label">Additional description</label>
                  <textarea className="input min-h-24" placeholder="Describe what you need..." value={wantForm.description} onChange={(e) => setWantForm({ ...wantForm, description: e.target.value })} required />
                </div>
                <div className="passit-form-two">
                  <div>
                    <label className="label">Suggested budget (DA, optional)</label>
                    <input className="input" type="number" min={0} placeholder="Optional" value={wantForm.budget} onChange={(e) => setWantForm({ ...wantForm, budget: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Contact preference</label>
                    <input className="input" value={wantForm.contactPref} onChange={(e) => setWantForm({ ...wantForm, contactPref: e.target.value })} />
                  </div>
                </div>
                <div className="passit-form-actions">
                  <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Publishing..." : editingWant ? "Save changes" : "Publish Request"}</button>
                  <button type="button" className="btn btn-outline" onClick={() => { setShowWantForm(false); setEditingWant(null); }}>Cancel</button>
                </div>
              </form>
            )}

            <div className="mb-4 max-w-md">
              <input className="input" type="search" placeholder="Search student requests..." value={wantQ} onChange={(e) => setWantQ(e.target.value)} />
            </div>

            <div className="passit-grid mb-8">
              {wants.length === 0 ? (
                <div className="passit-empty">No active student requests yet. Be the first to ask!</div>
              ) : (
                wants.map((w) => {
                  const isMine = w.requesterId === studentId;
                  return (
                    <article key={w.id} className="passit-card">
                      <div className="passit-card-top">
                        <span className="passit-tag passit-tag-price">{w.budget != null ? `Budget: ${w.budget} DA` : "Open budget"}</span>
                        <span className="text-[11px] text-[#6a7d76]">{new Date(w.createdAt).toLocaleDateString()}</span>
                      </div>
                      <h3 className="passit-card-title">{w.title}</h3>
                      <div className="passit-card-meta">
                        <span>{lang === "ar" ? w.subject.nameAr : w.subject.nameFr}</span>
                        <span>•</span>
                        <span>{w.academicLevel}</span>
                        <span>•</span>
                        <span>{w.materialType}</span>
                      </div>
                      {w.chapter && <div className="passit-card-delivery">Chapter: <b>{w.chapter}</b></div>}
                      <p className="passit-card-desc">{w.description}</p>
                      <div className="passit-card-foot">
                        <div className="passit-owner">
                          <span className="passit-owner-avatar">{w.requester.firstName?.[0]}{w.requester.lastName?.[0]}</span>
                          <span>{w.requester.firstName} {w.requester.lastName}</span>
                        </div>
                        {isMine ? (
                          <div className="passit-owner-actions">
                            <button type="button" onClick={() => {
                              setEditingWant(w);
                              setWantForm({
                                title: w.title,
                                subjectId: w.subjectId,
                                chapter: w.chapter || "",
                                academicLevel: w.academicLevel,
                                materialType: w.materialType,
                                description: w.description,
                                budget: w.budget != null ? String(w.budget) : "",
                                contactPref: w.contactPref || "",
                              });
                              setShowWantForm(true);
                            }}>Edit</button>
                            <button type="button" onClick={() => markWantFulfilled(w)}>Fulfilled</button>
                            <button type="button" className="is-danger" onClick={() => removeWant(w)}>Delete</button>
                          </div>
                        ) : (
                          <button type="button" className="passit-contact-btn" onClick={() => respondIHaveThis(w)}>
                            I Have This Material →
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>

            {studentId && (
              <div className="passit-two-col pt-6 border-t border-[#e3efe9]">
                <div>
                  <h3 className="passit-subtitle">Incoming Requests on Your Offers ({incoming.length})</h3>
                  {incoming.length === 0 ? <p className="passit-muted">No incoming requests yet.</p> : incoming.map((r) => (
                    <div key={r.id} className="passit-request-row">
                      <div>
                        <b>{r.requester?.firstName} {r.requester?.lastName}</b> — {r.material?.title}
                        <div className="passit-muted">{r.message || "Interested in this material"} • {r.status}</div>
                      </div>
                      {r.status === "PENDING" && (
                        <div className="passit-owner-actions">
                          <button type="button" onClick={() => decideRequest(r, "ACCEPTED")}>Accept</button>
                          <button type="button" className="is-danger" onClick={() => decideRequest(r, "DECLINED")}>Decline</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div>
                  <h3 className="passit-subtitle">Offers You Requested ({outgoing.length})</h3>
                  {outgoing.length === 0 ? <p className="passit-muted">You haven&apos;t requested any offers yet.</p> : outgoing.map((r) => (
                    <div key={r.id} className="passit-request-row">
                      <div>
                        <b>{r.material?.title}</b>
                        <div className="passit-muted">Owner: {r.material?.owner?.firstName} {r.material?.owner?.lastName} • {r.status}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* MY MESSAGES */}
        {section === "messages" && (
          <section className="passit-panel">
            <div className="passit-panel-head">
              <div>
                <span className="passit-eyebrow"><span className="passit-eyebrow-dot" /> My Messages</span>
                <h2 className="passit-section-title">Student Conversations</h2>
              </div>
              {unreadCount > 0 && <span className="badge">{unreadCount} unread</span>}
            </div>
            <div className="passit-messages-layout">
              <div className="passit-conv-list">
                {conversations.length === 0 && <p className="passit-muted">No conversations yet. Request a material or reply to a student request to start one.</p>}
                {conversations.map((c) => (
                  <button key={c.partnerId} type="button" className={`passit-conv ${activePartner === c.partnerId ? "is-active" : ""}`} onClick={() => loadThread(c.partnerId)}>
                    <span className="passit-owner-avatar">{c.partner.firstName?.[0]}{c.partner.lastName?.[0]}</span>
                    <span className="passit-conv-body">
                      <b>{c.partner.firstName} {c.partner.lastName}</b>
                      <span>{c.lastMessage}</span>
                    </span>
                    {c.unread && <span className="passit-unread" />}
                  </button>
                ))}
              </div>
              <div className="passit-thread">
                {activePartner ? (
                  <>
                    <div className="passit-thread-head">
                      <b>{partnerInfo?.firstName} {partnerInfo?.lastName}</b>
                      <span>Private messaging</span>
                    </div>
                    <div className="passit-thread-body">
                      {thread.length === 0 && <p className="passit-muted">Start the conversation.</p>}
                      {thread.map((m) => (
                        <div key={m.id} className={`passit-bubble ${m.senderId === studentId ? "is-mine" : ""}`}>
                          {m.material && <div className="passit-bubble-context">{m.material.isFree ? PASSIT_BADGE : m.material.title}</div>}
                          {m.wantRequest && <div className="passit-bubble-context">Request: {m.wantRequest.title}</div>}
                          <div>{m.body}</div>
                          {m.attachmentUrl && (
                            <div className="mt-2">
                              {m.attachmentMime?.startsWith("image/") ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={m.attachmentUrl} alt={m.attachmentName || "preview"} className="max-h-40 rounded-lg border border-white/30" />
                              ) : (
                                <a href={m.attachmentUrl} target="_blank" rel="noreferrer" className="underline text-xs">
                                  📄 {m.attachmentName || "Attachment"}
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    <form onSubmit={sendMessage} className="passit-thread-form">
                      <label className="btn btn-outline !py-2 !px-3 text-sm cursor-pointer shrink-0" title="Attach image or PDF">
                        📎
                        <input
                          type="file"
                          className="hidden"
                          accept=".pdf,image/*"
                          onChange={(e) => setReplyFile(e.target.files?.[0] || null)}
                        />
                      </label>
                      <input className="input" value={reply} onChange={(e) => setReply(e.target.value)} placeholder={replyFile ? `Attach: ${replyFile.name}` : "Write a message..."} />
                      <button type="submit" className="btn btn-primary">Send</button>
                    </form>
                  </>
                ) : (
                  <p className="passit-muted">Select a conversation to read and reply.</p>
                )}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
