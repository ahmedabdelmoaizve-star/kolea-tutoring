import fs from 'fs';
let s = fs.readFileSync('src/lib/i18n.tsx', 'utf8');

const block = `
  ccp: "حساب CCP",
  baridimob: "بريدي موب",
  paymentMethod: "طريقة الدفع",
  choosePayment: "اختر طريقة الدفع",
  bookTeacher: "حجز هذا الأستاذ",
  bookNow: "إرسال الطلب",
  bookingNote: "رسالة (اختياري)",
  myBookings: "حجوزاتي",
  bookings: "الحجوزات",
  bookingSent: "تم إرسال الطلب. تواصل مع الأستاذ لإتمام الدفع.",
  paymentDetails: "معلومات الدفع",
  noPaymentInfo: "لم يضف الأستاذ معلومات الدفع بعد.",
  pendingBooking: "قيد الانتظار",
  confirmed: "مؤكدة",
  cancelled: "ملغاة",
  confirm: "تأكيد",
  cancel: "إلغاء",
  totalBookings: "إجمالي الحجوزات",
  chooseModule: "اختر المادة",
  selectModule: "اختر مادة",`;
if (s.includes(block)) {
  s = s.replace(block, '');
  // insert after arabic totalAds
  s = s.replace('  totalAds: "?????? ?????????",', '  totalAds: "إجمالي الإعلانات",' + block);
  fs.writeFileSync('src/lib/i18n.tsx', s);
  console.log('moved');
} else {
  console.log('not found');
}
