import fs from 'fs';
const p = 'src/components/SiteHeader.tsx';
fs.writeFileSync(p, `"use client";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";

export function SiteHeader() {
  const { t, lang, setLang } = useI18n();
  return (
    <header className="sticky top-0 z-30 border-b border-[#dbe7e2] bg-white/90 backdrop-blur">
      <div className="container-shell flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3">
          <img src="/brand-photo.jpg" alt="Koléa Tutorat" className="h-11 w-11 rounded-xl object-cover border border-[#d7e5df] bg-white" />
          <div className="leading-tight">
            <div className="font-extrabold text-[#184a3a]">{t("brand")}</div>
            <div className="text-[11px] text-[#6a7f78] hidden sm:block">Pôle Universitaire de Koléa</div>
          </div>
        </Link>
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-xl border border-[#d7e5df] bg-white p-1">
            <button onClick={() => setLang("fr")} className={\`px-3 py-1.5 text-sm font-semibold rounded-lg \${lang === "fr" ? "bg-[#e8f3ee] text-[#1f5f4a]" : "text-[#5f726c]"}\`}>FR</button>
            <button onClick={() => setLang("ar")} className={\`px-3 py-1.5 text-sm font-semibold rounded-lg \${lang === "ar" ? "bg-[#e8f3ee] text-[#1f5f4a]" : "text-[#5f726c]"}\`}>AR</button>
          </div>
          <a href="#auth" className="btn btn-primary !py-2.5 !px-4 text-sm hidden sm:inline-flex">{t("login")}</a>
        </div>
      </div>
    </header>
  );
}
`);
console.log('ok');
