"use client";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";

export function SiteHeader() {
  const { t, lang, setLang } = useI18n();
  return (
    <header className="sticky top-0 z-30 border-b border-[#dbe7e2] bg-white/90 backdrop-blur">
      <div className="container-shell flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3">
          <img src="/brand-photo.jpg" alt="EduPlus" className="h-11 w-11 rounded-xl object-cover border border-[#d7e5df] bg-white" />
          <div className="leading-tight">
            <div className="font-extrabold text-[#184a3a]">{t("brand")}</div>
            <div className="text-[11px] text-[#6a7f78] hidden sm:block">Pôle Universitaire de Koléa</div>
          </div>
        </Link>
        <div className="flex items-center gap-2">
          <Link href="/pass-it" className="nav-link hidden sm:inline-flex items-center gap-1.5 font-bold text-[#1f5f4a]">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M12 6.5C9.8 5 6.5 4.6 3 5.2v13c3.5-.6 6.8-.2 9 1.3 2.2-1.5 5.5-1.9 9-1.3v-13c-3.5-.6-6.8-.2-9 1.3Z" />
              <path d="M12 6.5v13" />
            </svg>
            Pass It
          </Link>
          <div className="flex items-center rounded-xl border border-[#d7e5df] bg-white p-1">
            <button onClick={() => setLang("fr")} className={`px-3 py-1.5 text-sm font-semibold rounded-lg ${lang === "fr" ? "bg-[#e8f3ee] text-[#1f5f4a]" : "text-[#5f726c]"}`}>FR</button>
            <button onClick={() => setLang("ar")} className={`px-3 py-1.5 text-sm font-semibold rounded-lg ${lang === "ar" ? "bg-[#e8f3ee] text-[#1f5f4a]" : "text-[#5f726c]"}`}>AR</button>
          </div>
          <a href="#auth" className="btn btn-primary !py-2.5 !px-4 text-sm hidden sm:inline-flex">{t("login")}</a>
        </div>
      </div>
    </header>
  );
}
