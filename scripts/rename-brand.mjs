import fs from 'fs';

function rep(file, pairs) {
  let s = fs.readFileSync(file, 'utf8');
  for (const [a,b] of pairs) {
    if (!s.includes(a)) { console.log('MISS', file, JSON.stringify(a.slice(0,40))); process.exit(2); }
    s = s.split(a).join(b);
  }
  fs.writeFileSync(file, s);
  console.log('ok', file);
}

rep('src/lib/i18n.tsx', [
  ['  brand: "Koléa Tutorat",', '  brand: "EduPlus",'],
  ["  tagline: \"La plateforme d'entraide académique du Pôle Universitaire de Koléa\",", "  tagline: \"La plateforme d'entraide académique du Pôle Universitaire de Koléa\","] ,
  ['  footer: "© 2026 Koléa Tutorat — Pôle Universitaire de Koléa. Tous droits réservés.",', '  footer: "© 2026 EduPlus — Pôle Universitaire de Koléa. Tous droits réservés.",'],
  ['  brand: "دروس القليعة",', '  brand: "EduPlus",'],
  ['  footer: "© 2026 دروس القليعة — القطب الجامعي بالقليعة. جميع الحقوق محفوظة.",', '  footer: "© 2026 EduPlus — القطب الجامعي بالقليعة. جميع الحقوق محفوظة.",'],
]);

rep('src/app/layout.tsx', [
  ['  title: "Koléa Tutorat | دروس القليعة",', '  title: "EduPlus | منصة المساندة الأكاديمية",'],
  ["    \"Plateforme d'entraide académique pour les étudiants du Pôle Universitaire de Koléa.\",", "    \"Plateforme d'entraide académique pour les étudiants du Pôle Universitaire de Koléa.\","],
]);

rep('src/components/SiteHeader.tsx', [
  ['alt="Koléa Tutorat"', 'alt="EduPlus"'],
]);

rep('src/components/DashboardShell.tsx', [
  ['alt="Koléa Tutorat"', 'alt="EduPlus"'],
]);

rep('src/app/page.tsx', [
  ['alt="Koléa Tutorat"', 'alt="EduPlus"'],
]);

rep('README.md', [
  ['# Koléa Tutorat — Pôle Universitaire de Koléa', '# EduPlus — Pôle Universitaire de Koléa'],
  ['Plateforme web complète (FR/AR) pour connecter les étudiants et les tuteurs du Pôle Universitaire de Koléa.', 'Plateforme web complète (FR/AR) pour connecter les étudiants et les tuteurs du Pôle Universitaire de Koléa (EduPlus).'],
]);
