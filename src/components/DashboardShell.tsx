"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { QuickNav } from "@/components/QuickNav";
import { roleHome } from "@/lib/role";

export function DashboardShell({
  children,
  role,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  title: string;
  subtitle?: string;
}) {
  const { t, lang, setLang } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const [firstName, setFirstName] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store", credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        const p = d?.user?.studentProfile || d?.user?.teacherProfile;
        setFirstName(p?.firstName || "");
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const dashLabel = firstName ? `${t("dashboard")} | ${firstName}` : t("dashboard");
  const nav = role === "STUDENT"
    ? [{ href: "/dashboard/student", label: dashLabel }, { href: "/pass-it", label: "Pass It" }, { href: "/buildit", label: "Build It" }, { href: "/feed", label: "Posts" }]
    : role === "TEACHER"
    ? [{ href: "/dashboard/teacher", label: dashLabel }, { href: "/feed", label: "Posts" }]
    : [{ href: "/dashboard/admin", label: dashLabel }];

  return (
    <div className="page-bg min-h-screen fade-in">
      <header className="sticky top-0 z-30 border-b border-[#dbe7e2] bg-white/90 backdrop-blur">
        <div className="container-shell flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <QuickNav me={{ role, firstName }} />
            <Link href={roleHome(role)} className="flex items-center gap-3">
              <span className="logo-animated-wrap rounded-xl"><img src="/brand-photo.jpg" alt="EduPlus" className="logo-animated h-10 w-10 rounded-xl object-cover border border-[#d7e5df] bg-white" /></span>
              <div className="leading-tight">
                <div className="font-extrabold text-[#184a3a]">{t("brand")}</div>
                <div className="text-[11px] text-[#6a7f78] hidden sm:block">{role === "ADMIN" ? t("admin") : role === "TEACHER" ? t("teacher") : t("student")}</div>
              </div>
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <nav className="hidden md:flex items-center gap-1 mr-2">
              {nav.map((n) => (
                <Link key={n.href} href={n.href} className={`nav-link ${pathname === n.href ? "active" : ""}`}>{n.label}</Link>
              ))}
            </nav>
            <div className="flex items-center rounded-xl border border-[#d7e5df] bg-white p-1" aria-label={t("language")}>
            <button onClick={() => setLang("fr")} className={`px-2.5 py-1.5 text-sm font-semibold rounded-lg ${lang === "fr" ? "bg-[#e8f3ee] text-[#1f5f4a]" : "text-[#5f726c] hover:text-[#1f5f4a]"}`}>FR</button>
            <button onClick={() => setLang("en")} className={`px-2.5 py-1.5 text-sm font-semibold rounded-lg ${lang === "en" ? "bg-[#e8f3ee] text-[#1f5f4a]" : "text-[#5f726c] hover:text-[#1f5f4a]"}`}>EN</button>
            <button onClick={() => setLang("ar")} className={`px-2.5 py-1.5 text-sm font-semibold rounded-lg ${lang === "ar" ? "bg-[#e8f3ee] text-[#1f5f4a]" : "text-[#5f726c] hover:text-[#1f5f4a]"}`}>AR</button>
          </div>
            <button onClick={logout} className="btn btn-outline !py-2.5 !px-4 text-sm">{t("logout")}</button>
          </div>
        </div>
      </header>
      <main className="container-shell py-8 reveal">
        <div className="mb-6">
          <h1 className="section-title">{title}</h1>
          {subtitle && <p className="text-[#64766f] mt-1">{subtitle}</p>}
        </div>
        {children}
      </main>
    </div>
  );
}
