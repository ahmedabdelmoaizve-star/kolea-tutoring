import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
const prisma = new PrismaClient();

const subjects = await prisma.subject.findMany();
const bySlug = Object.fromEntries(subjects.map(s => [s.slug, s]));

const teachers = [
  {
    email: 'mohamed.benali@kolea.dz',
    password: 'Prof@1234',
    firstName: 'Mohamed',
    lastName: 'Benali',
    dob: '1998-04-12',
    institution: 'École Nationale Supérieure de Management (ENSM)',
    academicYear: 'M2',
    photoUrl: '/photo_2026-12-21_23-20-02.jpg',
    bio: 'Enseignant motivé, spécialisé en mathématiques appliquées. Cours clairs et structurés.',
    experience: '2 ans de tutorat universitaire (L1/L2).',
    ccp: '00456789 23',
    baridimob: '007999990045678923',
    subjectSlugs: ['analyse', 'algebre'],
  },
  {
    email: 'amina.hadj@kolea.dz',
    password: 'Prof@1234',
    firstName: 'Amina',
    lastName: 'Hadj',
    dob: '1999-09-03',
    institution: 'École Supérieure des Sciences Commerciales (ESSC)',
    academicYear: 'M2',
    photoUrl: '/photo_2026-12-21_23-20-06.jpg',
    bio: 'Aide en comptabilité et analyse financière avec méthodes simples et exercices corrigés.',
    experience: '3 ans d’accompagnement des étudiants en L1-L3.',
    ccp: '00123456 45',
    baridimob: '007999990012345645',
    subjectSlugs: ['comptabilite', 'analyse-financiere'],
  },
  {
    email: 'yasmine.kaci@kolea.dz',
    password: 'Prof@1234',
    firstName: 'Yasmine',
    lastName: 'Kaci',
    dob: '2000-01-21',
    institution: 'École des Hautes Études Commerciales (EHEC)',
    academicYear: 'M1',
    photoUrl: '/photo_2026-12-21_23-20-10.jpg',
    bio: 'Passionnée par l’économie et la pédagogie. Explications simplifiées et suivi régulier.',
    experience: '1 an de soutien en économie et statistiques.',
    ccp: '00987654 11',
    baridimob: '007999990098765411',
    subjectSlugs: ['economie', 'statistiques'],
  },
  {
    email: 'sara.mansouri@kolea.dz',
    password: 'Prof@1234',
    firstName: 'Sara',
    lastName: 'Mansouri',
    dob: '1997-11-30',
    institution: 'École Supérieure de Gestion et d\'Économie Numérique (ESGEN)',
    academicYear: 'M2',
    photoUrl: '/photo_2026-12-21_23-20-14.jpg',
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
