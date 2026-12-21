import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const subject = searchParams.get("subject") || "";
  const institution = searchParams.get("institution") || "";
  const q = searchParams.get("q") || "";

  const teachers = await prisma.teacherProfile.findMany({
    where: {
      user: { role: "TEACHER", status: "APPROVED" },
      ...(subject ? { subjects: { some: { subjectId: subject } } } : {}),
      ...(institution ? { institution } : {}),
      ...(q
        ? {
            OR: [
              { firstName: { contains: q } },
              { lastName: { contains: q } },
            ],
          }
        : {}),
    },
    include: {
      subjects: { include: { subject: true } },
      advertisements: { where: { isActive: true }, include: { subject: true }, orderBy: { createdAt: "desc" } },
      socialAccounts: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ teachers });
}
