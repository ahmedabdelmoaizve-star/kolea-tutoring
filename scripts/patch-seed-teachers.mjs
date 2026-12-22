import fs from 'fs';
let s = fs.readFileSync('scripts/seed-teachers.mjs','utf8');
const pairs = [
  ["firstName: 'Mohamed'", "firstName: 'Islem'"],
  ["lastName: 'Benali'", "lastName: 'Benlahcene'"],
  ["'/photo_2026-12-21_23-20-02.jpg'", "'/islem-benlahcene.png'"],
  ["firstName: 'Amina'", "firstName: 'Ismail'"],
  ["lastName: 'Hadj'", "lastName: 'Mehezam'"],
  ["'/photo_2026-12-21_23-20-06.jpg'", "'/ismail-mehezam.png'"],
  ["firstName: 'Yasmine'", "firstName: 'Racha'"],
  ["lastName: 'Kaci'", "lastName: 'Brahimi'"],
  ["'/photo_2026-12-21_23-20-10.jpg'", "'/racha-brahimi.png'"],
  ["firstName: 'Sara'", "firstName: 'Mala'"],
  ["lastName: 'Mansouri'", "lastName: 'Boukhatem'"],
  ["'/photo_2026-12-21_23-20-14.jpg'", "'/mala-boukhatem.png'"],
  ["institution: 'École Nationale Supérieure de Management (ENSM)'", "institution: 'École des Hautes Études Commerciales (EHEC)'"],
  ["institution: 'École Supérieure des Sciences Commerciales (ESSC)'", "institution: 'École des Hautes Études Commerciales (EHEC)'"],
  ["institution: 'École Supérieure de Gestion et d\\'Économie Numérique (ESGEN)'", "institution: 'École des Hautes Études Commerciales (EHEC)'"],
];
for (const [a,b] of pairs) { if (!s.includes(a)) { console.log('MISS',a); process.exit(2); } s = s.split(a).join(b); }
fs.writeFileSync('scripts/seed-teachers.mjs', s);
console.log('ok');
