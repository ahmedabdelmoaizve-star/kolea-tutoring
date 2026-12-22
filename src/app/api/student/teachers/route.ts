import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const subject = searchParams.get("subject") || "";
  const institution = searchParams.get("institution") || "";
  const q = searchParams.get("q") || "";
  const format = searchParams.get("format") || ""; // ONLINE | IN_PERSON
  const maxPrice = Number(searchParams.get("maxPrice") || 0);
  const lessonType = searchParams.get("lessonType") || ""; // INDIVIDUAL | GROUP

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
      ...((format || maxPrice > 0) ? {
        tutoringProfile: {
          is: {
            isActive: true,
            ...(format === "ONLINE" ? { formatOnline: true } : {}),
            ...(format === "IN_PERSON" ? { formatInPerson: true } : {}),
            ...(maxPrice > 0 ? (lessonType === "GROUP"
              ? { priceGroup: { lte: maxPrice } }
              : { priceIndividual: { lte: maxPrice } }) : {}),
          },
        },
      } : {}),
    },
    include: {
      subjects: { include: { subject: true } },
      advertisements: { where: { isActive: true }, include: { subject: true }, orderBy: { createdAt: "desc" } },
      socialAccounts: true,
      tutoringProfile: { include: { slots: { where: { isActive: true }, orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }] } } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ teachers });
}
