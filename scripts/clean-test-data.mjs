import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
const users = await prisma.user.findMany({ where: { email: { endsWith: "@test.dz" } }, select: { id: true } });
for (const u of users) {
  await prisma.user.delete({ where: { id: u.id } }).catch(() => {});
}
console.log("cleaned test users", users.length);
await prisma.$disconnect();
