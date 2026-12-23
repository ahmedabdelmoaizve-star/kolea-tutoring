"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { useI18n } from "@/lib/i18n";
import { FeedPage } from "@/components/feed/FeedPage";

type Teacher = {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  institution: string;
  academicYear: string;
  photoUrl: string | null;
  bio: string | null;
  experience: string | null;
  ccp: string | null;
  baridimob: string | null;
  subjects: { subject: { id: string; nameFr: string; nameAr: string } }[];
  advertisements: { id: string; title: string | null; description: string; experience: string | null; method: string | null; availability: string | null; contactInfo: string | null; subject: { nameFr: string; nameAr: string } }[];
  socialAccounts: { platform: string; url: string }[];
};

const socialIcons: Record<string, string> = {
  facebook: "M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v7h4v-7h3l1-4h-4V8a1 1 0 0 1 1-1Z",
  instagram: "M12 8a4 4 0 1 0 4 4 4 4 0 0 0-4-4Zm7-1a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7Z",
  whatsapp: "M12 3a9 9 0 0 0-8 13l-1 4 4-1a9 9 0 1 0 5-16Zm4 12c-.2 1-1.5 2-3 2a7 7 0 0 1-4-2c-1-1-2-2.5-2-4 0-1.5.8-2.2 1.3-2.7a1 1 0 0 1 1.4.1l1 1.2a1 1 0 0 1 .1 1l-.6.8a5 5 0 0 0 2 2l.8-.6a1 1 0 0 1 1 .1l1.2 1a1 1 0 0 1 .1 1.1Z",
  telegram: "m21 3-3 18-5-5-3 3-2-7L3 10 21 3Z",
  linkedin: "M6 9v11H3V9h3Zm1.5-4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM21 14v6h-3v-6c0-2-3-2-3 0v6h-3V9h3v1c1-1 3-1.5 4.5-.5 1.5 1 1.5 2.5 1.5 4.5Z",
};

export default function TeacherProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { t, lang } = useI18n();
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [loading, setLoading] = useState(true);
  const [id, setId] = useState<string>("");
  const [booking, setBooking] = useState({ subjectId: "", paymentMethod: "CCP", note: "" });
  const [bookingMsg, setBookingMsg] = useState<{type:"success"|"error";text:string}|null>(null);
  const [bookingBusy, setBookingBusy] = useState(false);

  useEffect(() => { params.then(p => setId(p.id)); }, [params]);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/teachers/${id}`)
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(d => {
        setTeacher(d.teacher);
        if (d.teacher?.subjects?.[0]?.subject?.id) setBooking(b => ({ ...b, subjectId: d.teacher.subjects[0].subject.id }));
      })
      .catch(() => setTeacher(null))
      .finally(() => setLoading(false));
  }, [id]);

  async function submitBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!teacher) return;
    setBookingBusy(true);
    setBookingMsg(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teacherId: teacher.id, ...booking }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "UNAUTHORIZED") setBookingMsg({ type: "error", text: t("login") + " required" });
        else if (data.error === "PAYMENT_NOT_CONFIGURED") setBookingMsg({ type: "error", text: t("noPaymentInfo") });
        else setBookingMsg({ type: "error", text: t("genericError") });
        return;
      }
      setBookingMsg({ type: "success", text: t("bookingSent") });
      setBooking(b => ({ ...b, note: "" }));
    } catch {
      setBookingMsg({ type: "error", text: t("genericError") });
    } finally {
      setBookingBusy(false);
    }
  }

  return (
    <div className="page-bg min-h-screen">
      <SiteHeader />
      <main className="container-shell py-8">
        <Link href="/dashboard/student" className="text-sm font-semibold text-[#1f5f4a] hover:underline">← {t("back")}</Link>

        {loading ? (
          <div className="card p-10 text-center mt-5 text-[#6a7d76]">...</div>
        ) : !teacher ? (
          <div className="card p-10 text-center mt-5 text-[#6a7d76]">{t("noResults")}</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-5">
            <aside className="card p-6 h-fit lg:col-span-1 reveal">
              <div className="h-28 w-28 rounded-3xl bg-[#e8f3ee] text-[#1f5f4a] flex items-center justify-center text-4xl font-bold overflow-hidden mx-auto">
                {teacher.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={teacher.photoUrl} alt="" className="h-full w-full object-cover" />
                ) : <span>{teacher.firstName[0]}{teacher.lastName[0]}</span>}
              </div>
              <h1 className="text-center text-2xl font-extrabold text-[#183c30] mt-4">{teacher.firstName} {teacher.lastName}</h1>
              <p className="text-center text-[#64766f] mt-1">{teacher.institution}</p>
              <p className="text-center text-sm text-[#7a8a85]">{t("year")}: {teacher.academicYear}</p>

              <div className="divider" />
              <h2 className="text-sm font-bold text-[#2f5a4c] mb-2">{t("taughtSubjects")}</h2>
              <div className="flex flex-wrap gap-2">
                {teacher.subjects.map(s => <span key={s.subject.id} className="badge">{lang === "ar" ? s.subject.nameAr : s.subject.nameFr}</span>)}
              </div>

              {teacher.bio && <><div className="divider" /><p className="text-sm text-[#5f726c] leading-relaxed">{teacher.bio}</p></>}
              {teacher.experience && <><div className="divider" /><h2 className="text-sm font-bold text-[#2f5a4c] mb-1">{t("experience")}</h2><p className="text-sm text-[#5f726c]">{teacher.experience}</p></>}

              <div className="divider" />
              <h2 className="text-sm font-bold text-[#2f5a4c] mb-3">{t("contact")}</h2>
              <div className="flex flex-wrap justify-center gap-3">
                {teacher.socialAccounts.map(s => (
                  <a key={s.platform} href={s.url} target="_blank" rel="noopener noreferrer" title={s.platform}
                    className="h-11 w-11 rounded-xl bg-[#e8f3ee] text-[#1f5f4a] flex items-center justify-center hover:bg-[#d5e9df] transition">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d={socialIcons[s.platform] || socialIcons.whatsapp} /></svg>
                  </a>
                ))}
                {teacher.socialAccounts.length === 0 && <p className="text-sm text-[#6a7d76]">—</p>}
              </div>
            </aside>

            <section className="lg:col-span-2 space-y-4 reveal reveal-delay-1">
              <div className="card p-6">
                <h2 className="font-bold text-lg text-[#1f3e34] mb-1">{t("bookTeacher")}</h2>
                <p className="text-sm text-[#64766f] mb-4">{t("chooseModule")} / {t("choosePayment")}</p>
                {bookingMsg && <div className={`alert ${bookingMsg.type === "success" ? "alert-success" : "alert-error"} mb-4`}>{bookingMsg.text}</div>}
                <form onSubmit={submitBooking} className="space-y-4">
                  <div>
                    <label className="label">{t("selectModule")}</label>
                    <select className="input" value={booking.subjectId} onChange={e => setBooking({ ...booking, subjectId: e.target.value })} required>
                      <option value="">{t("selectModule")}</option>
                      {teacher.subjects.map(s => <option key={s.subject.id} value={s.subject.id}>{lang === "ar" ? s.subject.nameAr : s.subject.nameFr}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">{t("paymentMethod")}</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className={`chip !p-4 ${booking.paymentMethod === "CCP" ? "border-[#1f5f4a] bg-[#eef7f3]" : ""}`}>
                        <input type="radio" name="pm" checked={booking.paymentMethod === "CCP"} onChange={() => setBooking({ ...booking, paymentMethod: "CCP" })} />
                        <div>
                          <div className="font-semibold">CCP</div>
                          <div className="text-xs text-[#6a7d76]" dir="ltr">{teacher.ccp || t("noPaymentInfo")}</div>
                        </div>
                      </label>
                      <label className={`chip !p-4 ${booking.paymentMethod === "BARIDIMOB" ? "border-[#1f5f4a] bg-[#eef7f3]" : ""}`}>
                        <input type="radio" name="pm" checked={booking.paymentMethod === "BARIDIMOB"} onChange={() => setBooking({ ...booking, paymentMethod: "BARIDIMOB" })} />
                        <div>
                          <div className="font-semibold">BaridiMob</div>
                          <div className="text-xs text-[#6a7d76]" dir="ltr">{teacher.baridimob || t("noPaymentInfo")}</div>
                        </div>
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="label">{t("bookingNote")}</label>
                    <textarea className="input min-h-20" value={booking.note} onChange={e => setBooking({ ...booking, note: e.target.value })} />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={bookingBusy}>{bookingBusy ? "..." : t("bookNow")}</button>
                </form>
              </div>

              <h2 className="font-bold text-lg text-[#1f3e34]">{t("teacherAds")}</h2>
              {teacher.advertisements.length === 0 ? (
                <div className="card p-10 text-center text-[#6a7d76]">{t("noAdsYet")}</div>
              ) : teacher.advertisements.map(ad => (
                <div key={ad.id} className="card p-6">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <span className="badge">{lang === "ar" ? ad.subject.nameAr : ad.subject.nameFr}</span>
                    {ad.title && <h3 className="font-bold text-[#1f3e34]">{ad.title}</h3>}
                  </div>
                  <p className="text-[#4d605a] mt-3 leading-relaxed">{ad.description}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-sm">
                    {ad.experience && <div><span className="font-bold">{t("experience")}:</span> {ad.experience}</div>}
                    {ad.method && <div><span className="font-bold">{t("method")}:</span> {ad.method}</div>}
                    {ad.availability && <div><span className="font-bold">{t("availability")}:</span> {ad.availability}</div>}
                    {ad.contactInfo && <div dir="ltr" className="text-left"><span className="font-bold">{t("contactInfo")}:</span> {ad.contactInfo}</div>}
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}
        <section className="card p-6 mt-6">
          <h2 className="text-xl font-bold text-[#1f3e34] mb-4">Teacher Posts</h2>
          <FeedPage teacherId={id} />
        </section>
      </main>
    </div>
  );
}
