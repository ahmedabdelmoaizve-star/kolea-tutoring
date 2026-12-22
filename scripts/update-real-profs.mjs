import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const dir = 'public';
const photos = [
  ['islem benlahcene.png', 'islem-benlahcene.png'],
  ['ISMAIL MEHEZEM.png', 'ismail-mehezam.png'],
  ['racha brahimi.png', 'racha-brahimi.png'],
  ['MALA BOUKHATEM.png', 'mala-boukhatem.png'],
];
for (const [from, to] of photos) {
  const src = path.join(dir, from), dst = path.join(dir, to);
  if (fs.existsSync(src)) { fs.renameSync(src, dst); console.log('renamed', from, '->', to); }
  else if (fs.existsSync(dst)) console.log('already', to);
  else console.log('MISSING', from);
}

const prisma = new PrismaClient();
const updates = [
  { email: 'mohamed.benali@kolea.dz', firstName: 'Islem', lastName: 'Benlahcene', photoUrl: '/islem-benlahcene.png' },
  { email: 'amina.hadj@kolea.dz', firstName: 'Ismail', lastName: 'Mehezam', photoUrl: '/ismail-mehezam.png' },
  { email: 'yasmine.kaci@kolea.dz', firstName: 'Racha', lastName: 'Brahimi', photoUrl: '/racha-brahimi.png' },
  { email: 'sara.mansouri@kolea.dz', firstName: 'Mala', lastName: 'Boukhatem', photoUrl: '/mala-boukhatem.png' },
];
const institution = 'École des Hautes Études Commerciales (EHEC)';

for (const u of updates) {
  const user = await prisma.user.findUnique({ where: { email: u.email }, include: { teacherProfile: true } });
  if (!user?.teacherProfile) { console.log('NO USER', u.email); continue; }
  await prisma.teacherProfile.update({
    where: { id: user.teacherProfile.id },
    data: { firstName: u.firstName, lastName: u.lastName, institution, photoUrl: u.photoUrl },
  });
  console.log('updated', u.email, '->', u.firstName, u.lastName, '| EHEC |', u.photoUrl);
}
await prisma.$disconnect();
