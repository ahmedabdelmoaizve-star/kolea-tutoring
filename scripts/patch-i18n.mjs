import fs from 'fs';
const p='src/lib/i18n.tsx';
let s=fs.readFileSync(p,'utf8');
const fr=`
  ccp: "Compte CCP",
  baridimob: "BaridiMob",
  paymentMethod: "Méthode de paiement",
  choosePayment: "Choisir la méthode de paiement",
  bookTeacher: "Réserver ce professeur",
  bookNow: "Envoyer la demande",
  bookingNote: "Message (optionnel)",
  myBookings: "Mes réservations",
  bookings: "Réservations",
  bookingSent: "Demande envoyée. Contactez le professeur pour finaliser le paiement.",
  paymentDetails: "Détails de paiement",
  noPaymentInfo: "Le professeur n'a pas encore ajouté ses informations de paiement.",
  pendingBooking: "En attente",
  confirmed: "Confirmée",
  cancelled: "Annulée",
  confirm: "Confirmer",
  cancel: "Annuler",
  totalBookings: "Total réservations",
  chooseModule: "Choisir un module",
  selectModule: "Sélectionner un module",`;
const ar=`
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
s=s.replace('  totalAds: "Total annonces",', '  totalAds: "Total annonces",'+fr);
s=s.replace(/  totalAds: ".*?",\n/, (m)=> m + ar + "\n");
fs.writeFileSync(p,s,'utf8');
console.log('ok');
