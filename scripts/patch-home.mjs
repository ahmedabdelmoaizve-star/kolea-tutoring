import fs from 'fs';
let s = fs.readFileSync('src/app/page.tsx','utf8');
const old = `<section className="pt-2 lg:pt-8">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#e8f3ee] text-[#1f5f4a] px-4 py-2 text-sm font-semibold mb-6">
              <span className="h-2 w-2 rounded-full bg-[#2e8b63]" />
              {t("heroBadge")}
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight tracking-tight text-[#173b30] max-w-xl">
              {t("tagline")}
            </h1>
            <p className="mt-5 text-lg text-[#5b6f69] max-w-xl leading-relaxed">
              {t("heroDesc")}
            </p>`;
const neu = `<section className="pt-2 lg:pt-8">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#e8f3ee] text-[#1f5f4a] px-4 py-2 text-sm font-semibold mb-6">
              <span className="h-2 w-2 rounded-full bg-[#2e8b63]" />
              {t("heroBadge")}
            </span>
            <div className="flex items-center gap-5 mb-5">
              <img src="/brand-photo.jpg" alt="Koléa Tutorat" className="h-20 w-20 sm:h-24 sm:w-24 rounded-2xl object-cover border border-[#d7e5df] shadow-sm bg-white" />
              <div className="text-sm text-[#5b6f69] max-w-xs">{t("brand")}</div>
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight tracking-tight text-[#173b30] max-w-xl">
              {t("tagline")}
            </h1>
            <p className="mt-5 text-lg text-[#5b6f69] max-w-xl leading-relaxed">
              {t("heroDesc")}
            </p>`;
if(!s.includes(old)){ console.log('NOT FOUND'); process.exit(2); }
s=s.replace(old, neu);
fs.writeFileSync('src/app/page.tsx',s); console.log('ok');
