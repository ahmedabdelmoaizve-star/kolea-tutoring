const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

const subjects = [
  { slug: "analyse", nameFr: "Analyse", nameAr: "التحليل" },
  { slug: "algebre", nameFr: "Algèbre", nameAr: "الجبر" },
  { slug: "comptabilite", nameFr: "Comptabilité", nameAr: "المحاسبة" },
  { slug: "economie", nameFr: "Économie", nameAr: "الاقتصاد" },
  { slug: "analyse-financiere", nameFr: "Analyse financière", nameAr: "التحليل المالي" },
  { slug: "probabilite", nameFr: "Probabilité", nameAr: "الاحتمالات" },
  { slug: "statistiques", nameFr: "Statistiques", nameAr: "الإحصاء" },
];

async function main() {
  for (const s of subjects) {
    await prisma.subject.upsert({
      where: { slug: s.slug },
      update: { nameFr: s.nameFr, nameAr: s.nameAr },
      create: s,
    });
  }

  const adminEmail = (process.env.ADMIN_EMAIL || "admin@kolea.dz").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin@12345";
  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existing) {
    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await bcrypt.hash(adminPassword, 10),
        role: "ADMIN",
        status: "ACTIVE",
      },
    });
    console.log("Admin created:", adminEmail);
  } else {
    console.log("Admin exists:", adminEmail);
  }
  console.log("Seed done. Subjects:", subjects.length);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
