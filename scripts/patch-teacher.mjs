import fs from 'fs';
let s = fs.readFileSync('src/app/dashboard/teacher/page.tsx', 'utf8');

s = s.replace(
`        experience: pRes.profile.experience || "",
        socials: pRes.profile.socialAccounts?.length ? pRes.profile.socialAccounts : [{ platform: "whatsapp", url: "" }],`,
`        experience: pRes.profile.experience || "",
        ccp: pRes.profile.ccp || "",
        baridimob: pRes.profile.baridimob || "",
        socials: pRes.profile.socialAccounts?.length ? pRes.profile.socialAccounts : [{ platform: "whatsapp", url: "" }],`
);

s = s.replace(
`      ["firstName", "lastName", "institution", "academicYear", "bio", "experience"].forEach(k => fd.append(k, profileForm[k] || ""));`,
`      ["firstName", "lastName", "institution", "academicYear", "bio", "experience", "ccp", "baridimob"].forEach(k => fd.append(k, profileForm[k] || ""));`
);

const oldBlock = `            <div><label className="label">{t("experience")}</label><textarea className="input min-h-24" value={profileForm.experience || ""} onChange={e => setProfileForm({ ...profileForm, experience: e.target.value })} /></div>
            <div>
              <label className="label">{t("photo")}</label>`;

const newBlock = `            <div><label className="label">{t("experience")}</label><textarea className="input min-h-24" value={profileForm.experience || ""} onChange={e => setProfileForm({ ...profileForm, experience: e.target.value })} /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><label className="label">{t("ccp")}</label><input className="input" dir="ltr" placeholder="CCP / Clé" value={profileForm.ccp || ""} onChange={e => setProfileForm({ ...profileForm, ccp: e.target.value })} /></div>
              <div><label className="label">{t("baridimob")}</label><input className="input" dir="ltr" placeholder="00799999..." value={profileForm.baridimob || ""} onChange={e => setProfileForm({ ...profileForm, baridimob: e.target.value })} /></div>
            </div>
            <div>
              <label className="label">{t("photo")}</label>`;
if (!s.includes(oldBlock)) { console.log('NOT FOUND'); process.exit(2); }
s = s.replace(oldBlock, newBlock);
fs.writeFileSync('src/app/dashboard/teacher/page.tsx', s);
console.log('ok');
