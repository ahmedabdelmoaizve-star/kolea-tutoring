import fs from 'fs';
let s = fs.readFileSync('src/app/dashboard/student/page.tsx','utf8');

s = s.replace(
`  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");`,
`  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [bookings, setBookings] = useState<any[]>([]);
  const [bookingMsg, setBookingMsg] = useState<string | null>(null);`
);

s = s.replace(
`  useEffect(() => {
    fetch("/api/auth/me").then(r => r.json()).then(d => {
      const p = d.user?.studentProfile;
      if (p) setName(p.firstName);
    }).catch(() => {});
    fetch("/api/subjects").then(r => r.json()).then(d => setSubjects(d.subjects || []));
  }, []);`,
`  async function loadBookings() {
    const r = await fetch("/api/bookings").then(r=>r.json()).catch(()=>({bookings:[]}));
    setBookings(r.bookings || []);
  }

  useEffect(() => {
    fetch("/api/auth/me").then(r => r.json()).then(d => {
      const p = d.user?.studentProfile;
      if (p) setName(p.firstName);
    }).catch(() => {});
    fetch("/api/subjects").then(r => r.json()).then(d => setSubjects(d.subjects || []));
    loadBookings();
  }, []);`
);

s = s.replace(
`  function toggleSubject(id: string) {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }`,
`  function toggleSubject(id: string) {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  async function cancelBooking(id: string) {
    await fetch(\`/api/bookings/\${id}\`, { method: "PATCH", headers: {"Content-Type":"application/json"}, body: JSON.stringify({ status: "CANCELLED" }) });
    setBookingMsg(t("cancelled"));
    loadBookings();
  }`
);

s = s.replace(
`        <section className="lg:col-span-3 space-y-4">`,
`        <section className="lg:col-span-3 space-y-4">
          <div className="card p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 className="font-bold text-[#1f3e34] text-lg">{t("myBookings")}</h2>
              <span className="text-sm text-[#6a7d76]">{bookings.length}</span>
            </div>
            {bookingMsg && <div className="alert alert-success mb-3">{bookingMsg}</div>}
            {bookings.length === 0 ? (
              <p className="text-sm text-[#6a7d76]">{t("noResults")}</p>
            ) : (
              <div className="space-y-3">
                {bookings.map((b:any) => (
                  <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-[#e2ece7]">
                    <div>
                      <div className="font-semibold text-[#1f3e34]">{b.teacher?.firstName} {b.teacher?.lastName} — <span className="text-[#1f5f4a]">{lang==="ar"?b.subject?.nameAr:b.subject?.nameFr}</span></div>
                      <div className="text-xs text-[#6a7d76] mt-1">{t("paymentMethod")}: <b>{b.paymentMethod}</b> • {t("status")}: <b>{b.status}</b></div>
                      {b.note && <div className="text-xs text-[#6a7d76] mt-1">{b.note}</div>}
                    </div>
                    {b.status === "PENDING" && <button className="btn btn-danger !py-2 !px-3 text-sm" onClick={() => cancelBooking(b.id)}>{t("cancel")}</button>}
                  </div>
                ))}
              </div>
            )}
          </div>`
);

fs.writeFileSync('src/app/dashboard/student/page.tsx', s);
console.log('ok');
