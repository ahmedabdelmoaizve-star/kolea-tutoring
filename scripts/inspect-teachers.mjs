import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const list = await prisma.teacherProfile.findMany({ include: { user: true, subjects: { include: { subject: true } } }, orderBy: { createdAt: 'asc' } });
list.forEach(t => console.log(t.id, t.firstName, t.lastName, '|', t.user.email, '|', t.institution, '|', t.photoUrl, '|', t.subjects.map(x=>x.subject.nameFr).join(',')));
await prisma.$disconnect();
