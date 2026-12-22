import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
const prisma = new PrismaClient();

const subjects = await prisma.subject.findMany();
const bySlug = Object.fromEntries(subjects.map(s => [s.slug, s]));

const teachers = [
  {
    email: 'mohamed.benali@kolea.dz',
    password: 'Prof@1234',
    firstName: 'Islem',
    lastName: 'Benlahcene',
    dob: '1998-04-12',
    institution: 'École des Hautes Études Commerciales (EHEC)',
    academicYear: '1 MASTER',
    photoUrl: '/islem-benlahcene.png',
    bio: 'Enseignant motivé, spécialisé en mathématiques appliquées. Cours clairs et structurés.',
    experience: '2 ans de tutorat universitaire (Prépa et Tronc Commun).',
    ccp: '00456789 23',
    baridimob: '007999990045678923',
    subjectSlugs: ['analyse', 'algebre'],
  },
  {
    email: 'amina.hadj@kolea.dz',
    password: 'Prof@1234',
    firstName: 'Ismail',
    lastName: 'Mehezam',
    dob: '1999-09-03',
    institution: 'École des Hautes Études Commerciales (EHEC)',
    academicYear: '1 MASTER',
    photoUrl: '/ismail-mehezam.png',
    bio: 'Aide en comptabilité et analyse financière avec méthodes simples et exercices corrigés.',
    experience: '3 ans d’accompagnement des étudiants en Prépa et Tronc Commun.',
    ccp: '00123456 45',
    baridimob: '007999990012345645',
    subjectSlugs: ['comptabilite', 'analyse-financiere'],
  },
  {
    email: 'yasmine.kaci@kolea.dz',
    password: 'Prof@1234',
    firstName: 'Racha',
    lastName: 'Brahimi',
    dob: '2000-01-21',
    institution: 'École des Hautes Études Commerciales (EHEC)',
    academicYear: '1 MASTER',
    photoUrl: '/racha-brahimi.png',
    bio: 'Passionnée par l’économie et la pédagogie. Explications simplifiées et suivi régulier.',
    experience: '1 an de soutien en économie et statistiques.',
    ccp: '00987654 11',
    baridimob: '007999990098765411',
    subjectSlugs: ['economie', 'statistiques'],
  },
  {
    email: 'sara.mansouri@kolea.dz',
    password: 'Prof@1234',
    firstName: 'Mala',
    lastName: 'Boukhatem',
    dob: '1997-11-30',
    institution: 'École des Hautes Études Commerciales (EHEC)',
    academicYear: '1 MASTER',
    photoUrl: '/mala-boukhatem.png',
    bio: 'Tutrice en probabilités et statistiques, approche pratique orientée examens.',
    experience: '2 ans de tutorat et préparation aux examens.',
    ccp: '00334455 67',
    baridimob: '007999990033445567',
    subjectSlugs: ['probabilite', 'statistiques', 'analyse'],
  },
];

for (const t of teachers) {
  const exists = await prisma.user.findUnique({ where: { email: t.email } });
  if (exists) { console.log('exists', t.email); continue; }
  const subjectIds = t.subjectSlugs.map(slug => bySlug[slug].id);
  const user = await prisma.user.create({
    data: {
      email: t.email,
      passwordHash: await bcrypt.hash(t.password, 10),
      role: 'TEACHER',
      status: 'APPROVED',
      teacherProfile: {
        create: {
          firstName: t.firstName,
          lastName: t.lastName,
          dateOfBirth: new Date(t.dob),
          institution: t.institution,
          academicYear: t.academicYear,
          photoUrl: t.photoUrl,
          bio: t.bio,
          experience: t.experience,
          ccp: t.ccp,
          baridimob: t.baridimob,
          subjects: { create: subjectIds.map(id => ({ subjectId: id })) },
          transcripts: { create: subjectIds.map(id => ({ subjectId: id, fileUrl: '', fileName: 'verified-manual', status: 'APPROVED' })) },
          advertisements: {
            create: [{
              subjectId: subjectIds[0],
              title: `Cours de ${bySlug[t.subjectSlugs[0]].nameFr}`,
              description: t.bio,
              experience: t.experience,
              method: 'Présentiel / en ligne',
              availability: 'Selon rendez-vous',
              contactInfo: t.email,
              isActive: true,
            }]
          }
        }
      }
    },
    include: { teacherProfile: true }
  });
  console.log('created', user.email, user.teacherProfile?.id);
}

console.log('done');
await prisma.$disconnect();
