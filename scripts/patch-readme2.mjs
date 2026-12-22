import fs from 'fs';
let s = fs.readFileSync('README.md','utf8');
s = s.replace('mohamed.benali@kolea.dz', 'mohamed.benali@kolea.dz (Islem Benlahcene)');
s = s.replace('(et amina.hadj / yasmine.kaci / sara.mansouri @kolea.dz)', '(et amina.hadj / yasmine.kaci / sara.mansouri @kolea.dz = Ismail Mehezam, Racha Brahimi, Mala Boukhatem)');
fs.writeFileSync('README.md', s);
console.log('ok');
