import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  if (session.role === "STUDENT") {
    const profile = await prisma.studentProfile.findUnique({ where: { userId: session.userId } });
    if (!profile) return NextResponse.json({ bookings: [] });
    const bookings = await prisma.booking.findMany({
      where: { studentId: profile.id },
      include: { teacher: true, subject: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ bookings });
  }

  if (session.role === "TEACHER") {
    const profile = await prisma.teacherProfile.findUnique({ where: { userId: session.userId } });
    if (!profile) return NextResponse.json({ bookings: [] });
    const bookings = await prisma.booking.findMany({
      where: { teacherId: profile.id },
      include: { student: true, subject: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ bookings });
  }

  if (session.role === "ADMIN") {
    const bookings = await prisma.booking.findMany({
      include: { student: true, teacher: true, subject: true },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return NextResponse.json({ bookings });
  }

  return NextResponse.json({ bookings: [] });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "STUDENT") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const student = await prisma.studentProfile.findUnique({ where: { userId: session.userId } });
  if (!student) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const body = await req.json();
  const { teacherId, subjectId, paymentMethod, note } = body || {};

  if (!teacherId || !subjectId || !["CCP", "BARIDIMOB"].includes(paymentMethod)) {
    return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
  }

  const teacher = await prisma.teacherProfile.findUnique({
    where: { id: teacherId },
    include: { user: true, subjects: true },
  });
  if (!teacher || teacher.user.status !== "APPROVED") return NextResponse.json({ error: "TEACHER_NOT_AVAILABLE" }, { status: 400 });
  if (!teacher.subjects.some((s) => s.subjectId === subjectId)) return NextResponse.json({ error: "SUBJECT_NOT_ALLOWED" }, { status: 400 });
  if (paymentMethod === "CCP" && !teacher.ccp) return NextResponse.json({ error: "PAYMENT_NOT_CONFIGURED" }, { status: 400 });
  if (paymentMethod === "BARIDIMOB" && !teacher.baridimob) return NextResponse.json({ error: "PAYMENT_NOT_CONFIGURED" }, { status: 400 });

  const booking = await prisma.booking.create({
    data: {
      studentId: student.id,
      teacherId,
      subjectId,
      paymentMethod,
      note: note?.trim() || null,
      status: "PENDING",
    },
    include: { teacher: true, subject: true },
  });

  return NextResponse.json({ booking });
}
