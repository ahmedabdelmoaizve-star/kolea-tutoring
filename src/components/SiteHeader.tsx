"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { roleHome } from "@/lib/role";
import { QuickNav } from "@/components/QuickNav";

type Me = { role?: string; firstName?: string };

export function SiteHeader() {
  const { t, lang, setLang } = useI18n();
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store", credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        const role = d?.user?.role;
        if (!role) { setMe(null); return; }
        const profile = d?.user?.studentProfile || d?.user?.teacherProfile;
        setMe({ role, firstName: profile?.firstName || "" });
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const homeHref = me?.role ? roleHome(me.role) : "/";
  const isLoggedIn = !!me?.role;

  return (
    <header className="sticky top-0 z-30 border-b border-[#dbe7e2] bg-white/90 backdrop-blur">
      <div className="container-shell flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <QuickNav me={me} />
          <Link href={homeHref} className="flex items-center gap-3">
            <span className="logo-animated-wrap rounded-xl"><img src="/brand-photo.jpg" alt="EduPlus" className="logo-animated h-11 w-11 rounded-xl object-cover border border-[#d7e5df] bg-white" /></span>
            <div className="leading-tight">
              <div className="font-extrabold text-[#184a3a]">{t("brand")}</div>
              <div className="text-[11px] text-[#6a7f78] hidden sm:block">PA'le Universitaire de KolAca</div>
            </div>
          </Link>
        </div>
        <div className="flex items-center gap-2">
          {isLoggedIn && <Link href="/feed" className="hidden md:inline-flex text-sm font-semibold text-[#3f6558] hover:text-[#1f5f4a] px-2">Posts</Link>}
          {isLoggedIn && <Link href="/buildit" className="hidden md:inline-flex text-sm font-semibold text-[#3f6558] hover:text-[#1f5f4a] px-2">Build It</Link>}
          <div className="flex items-center rounded-xl border border-[#d7e5df] bg-white p-1" aria-label={t("language")}>
            <button onClick={() => setLang("fr")} className={`px-2.5 py-1.5 text-sm font-semibold rounded-lg ${lang === "fr" ? "bg-[#e8f3ee] text-[#1f5f4a]" : "text-[#5f726c] hover:text-[#1f5f4a]"}`}>FR</button>
            <button onClick={() => setLang("en")} className={`px-2.5 py-1.5 text-sm font-semibold rounded-lg ${lang === "en" ? "bg-[#e8f3ee] text-[#1f5f4a]" : "text-[#5f726c] hover:text-[#1f5f4a]"}`}>EN</button>
            <button onClick={() => setLang("ar")} className={`px-2.5 py-1.5 text-sm font-semibold rounded-lg ${lang === "ar" ? "bg-[#e8f3ee] text-[#1f5f4a]" : "text-[#5f726c] hover:text-[#1f5f4a]"}`}>AR</button>
          </div>
          {me?.role ? (
            <Link href={homeHref} className="btn btn-outline !py-2.5 !px-4 text-sm hidden lg:inline-flex items-center gap-2">
              <span>{t("dashboard")}</span>
              {me.firstName ? <span className="text-[#1f5f4a] font-extrabold">| {me.firstName}</span> : null}
            </Link>
          ) : (
            <a href="#auth" className="btn btn-primary !py-2.5 !px-4 text-sm hidden sm:inline-flex">{t("login")}</a>
          )}
        </div>
      </div>
    </header>
  );
}
