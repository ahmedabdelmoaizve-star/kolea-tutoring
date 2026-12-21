import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const [totalStudents, totalTeachers, pendingTeachers, approvedTeachers, totalAds, totalBookings, pendingList, teachers, students, bookings] =
    await Promise.all([
      prisma.user.count({ where: { role: "STUDENT" } }),
      prisma.user.count({ where: { role: "TEACHER" } }),
      prisma.user.count({ where: { role: "TEACHER", status: "PENDING" } }),
      prisma.user.count({ where: { role: "TEACHER", status: "APPROVED" } }),
      prisma.advertisement.count(),
      prisma.booking.count(),
      prisma.user.findMany({
        where: { role: "TEACHER", status: "PENDING" },
        include: { teacherProfile: { include: { subjects: { include: { subject: true } }, transcripts: { include: { subject: true } } } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.findMany({
        where: { role: "TEACHER" },
        include: { teacherProfile: { include: { subjects: { include: { subject: true } }, transcripts: { include: { subject: true } } } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.findMany({
        where: { role: "STUDENT" },
        include: { studentProfile: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.booking.findMany({
        include: { student: true, teacher: true, subject: true },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    ]);

  return NextResponse.json({
    stats: { totalStudents, totalTeachers, pendingTeachers, approvedTeachers, totalAds, totalBookings },
    pendingList,
    teachers,
    students,
    bookings,
  });
}
