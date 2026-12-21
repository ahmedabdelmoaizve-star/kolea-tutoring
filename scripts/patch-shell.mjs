import fs from 'fs';
const p = 'src/components/DashboardShell.tsx';
let s = fs.readFileSync(p,'utf8');
s = s.replace(
`          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1f5f4a] text-white font-extrabold">K</div>
            <div className="leading-tight">
              <div className="font-extrabold text-[#184a3a]">{t("brand")}</div>
              <div className="text-[11px] text-[#6a7f78] hidden sm:block">{role === "ADMIN" ? t("admin") : role === "TEACHER" ? t("teacher") : t("student")}</div>
            </div>
          </Link>`,
`          <Link href="/" className="flex items-center gap-3">
            <img src="/brand-photo.jpg" alt="Koléa Tutorat" className="h-10 w-10 rounded-xl object-cover border border-[#d7e5df] bg-white" />
            <div className="leading-tight">
              <div className="font-extrabold text-[#184a3a]">{t("brand")}</div>
              <div className="text-[11px] text-[#6a7f78] hidden sm:block">{role === "ADMIN" ? t("admin") : role === "TEACHER" ? t("teacher") : t("student")}</div>
            </div>
          </Link>`
);
fs.writeFileSync(p,s); console.log('ok');
