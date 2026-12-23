"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/lib/i18n";
import { roleHome } from "@/lib/role";
import { CreatePostModal } from "@/components/posts/CreatePostModal";

type Me = { role?: string; firstName?: string } | null;

function Icon({ name }: { name: string }) {
  const common = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (name) {
    case "home": return <svg {...common}><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>;
    case "dashboard": return <svg {...common}><path d="M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z"/></svg>;
    case "teachers": return <svg {...common}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
    case "lessons": return <svg {...common}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/></svg>;
    case "passit": return <svg {...common}><path d="M4 7h16M7 7V5h10v2M6 7l1 12h10l1-12"/></svg>;
    case "buildit": return <svg {...common}><path d="M12 2 3 7l9 5 9-5-9-5Z"/><path d="m3 17 9 5 9-5"/><path d="m3 12 9 5 9-5"/></svg>;
    case "posts": return <svg {...common}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8"/></svg>;
    case "bookings": return <svg {...common}><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>;
    case "courses": return <svg {...common}><path d="m22 10-10-5L2 10l10 5 10-5Z"/><path d="M6 12v5c0 0 2.5 2 6 2s6-2 6-2v-5"/></svg>;
    case "messages": return <svg {...common}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>;
    case "notifications": return <svg {...common}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 7-3 7h18s-3 0-3-7"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>;
    case "profile": return <svg {...common}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
    case "settings": return <svg {...common}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1 1 0 0 0 .2 1.8l.1.1a2 2 0 0 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.8.2 1 1 0 0 0-.2.6V21a2 2 0 0 1-4 0v-.1a1 1 0 0 0-1.8-.2 1 1 0 0 0-1.8-.2l-.1.1a2 2 0 0 1-2.8-2.8l.1-.1a1 1 0 0 0-.2-1.8 1 1 0 0 0-.6-.2H3a2 2 0 0 1 0-4h.1a1 1 0 0 0 .2-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1 1 0 0 0 1.8-.2 1 1 0 0 0 .2-.6V3a2 2 0 0 1 4 0v.1a1 1 0 0 0 1.8.2 1 1 0 0 0 1.8.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1 1 0 0 0 .2 1.8 1 1 0 0 0 .6.2H21a2 2 0 0 1 0 4h-.1a1 1 0 0 0-.6.2Z"/></svg>;
    case "plus": return <svg {...common}><path d="M12 5v14M5 12h14"/></svg>;
    case "menu": return <svg {...common}><path d="M4 6h16M4 12h16M4 18h16"/></svg>;
    default: return <svg {...common}><circle cx="12" cy="12" r="9"/></svg>;
  }
}

function QuickNavInner({ me }: { me: Me }) {
  const { t, lang } = useI18n();
  const [openNav, setOpenNav] = useState(false);
  const [openPost, setOpenPost] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  useEffect(() => { setMounted(true); }, []);
  const isTeacher = me?.role === "TEACHER";
  const isLoggedIn = !!me?.role;
  const dash = me?.role ? roleHome(me.role) : "/";
  const homeHref = dash;

  const items = [
    { href: homeHref, label: t("home"), icon: "home", show: true },
    { href: dash, label: t("dashboard"), icon: "dashboard", show: isLoggedIn },
    { href: "/dashboard/student", label: t("teachers") || "Teachers", icon: "teachers", show: me?.role === "STUDENT" },
    { href: "/dashboard/teacher", label: t("myLessons") || "Lessons", icon: "lessons", show: isTeacher },
    { href: "/pass-it", label: "Pass It", icon: "passit", show: me?.role === "STUDENT" },
    { href: "/buildit", label: "Build It", icon: "buildit", show: isLoggedIn },
    { href: "/feed", label: t("posts") || "Posts", icon: "posts", show: isLoggedIn },
    { href: "/dashboard/student", label: t("myBookings") || "My Bookings", icon: "bookings", show: me?.role === "STUDENT" },
    { href: "/buildit", label: t("myCourses") || "My Courses", icon: "courses", show: isLoggedIn },
    { href: "/pass-it?tab=messages", label: t("messages") || "Messages", icon: "messages", show: me?.role === "STUDENT" },
    { href: dash, label: t("notifications") || "Notifications", icon: "notifications", show: isLoggedIn },
    { href: dash, label: t("profile") || "Profile", icon: "profile", show: isLoggedIn },
    { href: dash, label: t("settings") || "Settings", icon: "settings", show: isLoggedIn },
  ].filter(i => i.show);

  return (
    <>
      <button type="button" className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#d7e5df] bg-white text-[#1f5f4a]" onClick={()=>setOpenNav(true)} aria-label="Menu">
        <Icon name="menu" />
      </button>
      {isTeacher && (
        <button type="button" className="btn btn-primary !py-2.5 !px-3 sm:!px-4 text-sm flex items-center gap-2" onClick={()=>setOpenPost(true)}>
          <Icon name="plus" /><span className="hidden sm:inline">New Post</span><span className="sm:hidden">Post</span>
        </button>
      )}

      {openNav && mounted && createPortal(
        <div className="fixed inset-0 z-[10050]">
          <div className="absolute inset-0 bg-black/35" onClick={()=>setOpenNav(false)} />
          <aside className={`absolute top-0 bottom-0 w-[min(320px,88vw)] bg-white shadow-2xl p-5 overflow-y-auto ${lang === 'ar' ? 'right-0 border-l border-[#dbe7e2]' : 'left-0 border-r border-[#dbe7e2]'}`}>
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-3">
                <img src="/brand-photo.jpg" alt="EduPlus" className="h-10 w-10 rounded-xl object-cover border border-[#d7e5df]" />
                <div>
                  <div className="font-extrabold text-[#184a3a]">{t("brand")}</div>
                  <div className="text-xs text-[#6a7f78]">Quick access</div>
                </div>
              </div>
              <button type="button" className="btn btn-ghost !py-2 !px-3" onClick={()=>setOpenNav(false)}>✕</button>
            </div>

            {isTeacher && (
              <button type="button" className="btn btn-primary w-full mb-4 flex items-center justify-center gap-2" onClick={()=>{ setOpenNav(false); setOpenPost(true); }}>
                <Icon name="plus" /> Create New Post
              </button>
            )}

            <nav className="space-y-1">
              {items.map((item) => {
                const active = pathname === item.href || (item.href !== '/' && item.href !== dash && pathname?.startsWith(item.href));
                return (
                  <Link key={item.href + item.label} href={item.href} onClick={()=>setOpenNav(false)} className={`flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold transition ${active ? 'bg-[#eaf6f1] text-[#1f5f4a]' : 'text-[#415a53] hover:bg-[#f6faf8]'}`}>
                    <span className={`w-9 h-9 rounded-lg grid place-items-center ${active ? 'bg-white text-[#1f5f4a]' : 'bg-[#f3f8f6] text-[#5f746d]'}`}><Icon name={item.icon} /></span>
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>,
        document.body
      )}

      <CreatePostModal open={openPost} onClose={()=>setOpenPost(false)} />
    </>
  );
}

export function QuickNav({ me }: { me: Me }) {
  return <Suspense fallback={<button type="button" className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#d7e5df] bg-white text-[#1f5f4a]" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>}><QuickNavInner me={me} /></Suspense>;
}
