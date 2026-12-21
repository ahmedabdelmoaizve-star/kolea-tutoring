import fs from 'fs';
let s = fs.readFileSync('src/app/dashboard/teacher/page.tsx','utf8');

s = s.replace(
`  const [ads, setAds] = useState<Ad[]>([]);`,
`  const [ads, setAds] = useState<Ad[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);`
);

s = s.replace(
`  async function load() {
    setLoading(true);
    const [meRes, pRes, aRes] = await Promise.all([
      fetch("/api/auth/me").then(r => r.json()),
      fetch("/api/teacher/profile").then(r => r.json()),
      fetch("/api/teacher/ads").then(r => r.json()),
    ]);
    setMe(meRes.user);
    setProfile(pRes.profile);
    setAds(aRes.ads || []);`,
`  async function load() {
    setLoading(true);
    const [meRes, pRes, aRes, bRes] = await Promise.all([
      fetch("/api/auth/me").then(r => r.json()),
      fetch("/api/teacher/profile").then(r => r.json()),
      fetch("/api/teacher/ads").then(r => r.json()),
      fetch("/api/bookings").then(r => r.json()).catch(() => ({ bookings: [] })),
    ]);
    setMe(meRes.user);
    setProfile(pRes.profile);
    setAds(aRes.ads || []);
    setBookings(bRes.bookings || []);`
);

s = s.replace(
`        <button className={\`btn \${tab === "ads" ? "btn-primary" : "btn-outline"}\`} onClick={() => setTab("ads")}>{t("myAds")} ({ads.length})</button>`,
`        <button className={\`btn \${tab === "ads" ? "btn-primary" : "btn-outline"}\`} onClick={() => setTab("ads")}>{t("myAds")} ({ads.length})</button>
        <button className={\`btn \${tab === "bookings" as any ? "btn-primary" : "btn-outline"}\`} onClick={() => setTab("bookings" as any)}>{t("bookings")} ({bookings.length})</button>`
);

s = s.replace(
`      {tab === "ads" && (`,
`      {tab === ("bookings" as any) && (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>{t("student")}</th><th>{t("subject")}</th><th>{t("paymentMethod")}</th><th>{t("status")}</th><th>{t("actions")}</th></tr></thead>
            <tbody>
              {bookings.map((b:any) => (
                <tr key={b.id}>
                  <td className="font-semibold">{b.student?.firstName} {b.student?.lastName}</td>
                  <td>{lang==="ar"?b.subject?.nameAr:b.subject?.nameFr}</td>
                  <td>{b.paymentMethod}</td>
                  <td><span className={\`badge \${b.status==="CONFIRMED"?"badge-approved":b.status==="CANCELLED"?"badge-rejected":"badge-pending"}\`}>{b.status}</span></td>
                  <td className="flex gap-2">
                    {b.status==="PENDING" && <button className="btn btn-primary !py-1.5 !px-3 text-xs" onClick={async()=>{await fetch(\`/api/bookings/\${b.id}\`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:"CONFIRMED"})}); load();}}>{t("confirm")}</button>}
                    {b.status!=="CANCELLED" && <button className="btn btn-danger !py-1.5 !px-3 text-xs" onClick={async()=>{await fetch(\`/api/bookings/\${b.id}\`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:"CANCELLED"})}); load();}}>{t("cancel")}</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {bookings.length===0 && <p className="p-6 text-center text-sm text-[#6a7d76]">—</p>}
        </div>
      )}

      {tab === "ads" && (`
);

fs.writeFileSync('src/app/dashboard/teacher/page.tsx', s);
console.log('ok');
