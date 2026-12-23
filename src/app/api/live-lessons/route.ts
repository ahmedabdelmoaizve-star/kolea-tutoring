import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCommissionSettings, calcCommission } from "@/lib/settings";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const mine = searchParams.get("mine") === "true";
  const upcoming = searchParams.get("upcoming") === "true";

  if (session.role === "TEACHER" && mine) {
    const teacher = await prisma.teacherProfile.findUnique({ where: { userId: session.userId } });
    if (!teacher) return NextResponse.json({ lessons: [] });
    const lessons = await prisma.liveLesson.findMany({
      where: { teacherId: teacher.id },
      include: { subject: true, _count: { select: { bookings: true } }, bookings: { include: { student: { select: { id:true, firstName:true, lastName:true, photoUrl:true } } }, orderBy: { createdAt: "desc" } } },
      orderBy: { scheduledAt: "desc" },
    });
    return NextResponse.json({ lessons });
  }

  if (session.role === "STUDENT") {
    const student = await prisma.studentProfile.findUnique({ where: { userId: session.userId } });
    if (!student) return NextResponse.json({ lessons: [], myBookings: [] });
    if (mine) {
      const myBookings = await prisma.liveLessonBooking.findMany({
        where: { studentId: student.id },
        include: { lesson: { include: { subject: true, teacher: { select: { id:true, firstName:true, lastName:true, photoUrl:true } } } } },
        orderBy: { createdAt: "desc" },
      });
      // only expose meetLink when approved+paid
      const safe = myBookings.map(b => ({
        ...b,
        lesson: {
          ...b.lesson,
          meetLink: (b.status === "APPROVED" && b.paymentStatus === "CONFIRMED") ? b.lesson.meetLink : null,
        }
      }));
      return NextResponse.json({ bookings: safe });
    }
    // upcoming published lessons
    const where: any = { status: "PUBLISHED", scheduledAt: { gte: new Date(Date.now() - 6*3600*1000) } };
    const subjectId = searchParams.get("subjectId");
    const teacherId = searchParams.get("teacherId");
    if (subjectId) where.subjectId = subjectId;
    if (teacherId) where.teacherId = teacherId;
    const lessons = await prisma.liveLesson.findMany({
      where,
      include: { subject: true, teacher: { select: { id:true, firstName:true, lastName:true, photoUrl:true } }, _count: { select: { bookings: true } }, bookings: { where: { studentId: student.id }, select: { id:true, status:true, paymentStatus:true } } },
      orderBy: { scheduledAt: "asc" },
      take: 100,
    });
    const mapped = lessons.map(l => ({ ...l, myBooking: l.bookings[0] || null, bookings: undefined }));
    return NextResponse.json({ lessons: mapped });
  }

  // admin: all
  if (session.role === "ADMIN") {
    const lessons = await prisma.liveLesson.findMany({ include: { subject:true, teacher:{select:{id:true,firstName:true,lastName:true}}, _count:{select:{bookings:true}} }, orderBy:{scheduledAt:"desc"}, take:200 });
    return NextResponse.json({ lessons });
  }

  return NextResponse.json({ lessons: [] });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "TEACHER") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const teacher = await prisma.teacherProfile.findUnique({ where: { userId: session.userId }, include: { user:true } });
  if (!teacher || teacher.user.status !== "APPROVED") return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const body = await req.json();
  const title = String(body.title || "").trim().slice(0, 160);
  const description = String(body.description || "").trim().slice(0, 4000);
  const subjectId = body.subjectId ? String(body.subjectId) : null;
  const moduleName = String(body.moduleName || "").trim().slice(0, 160) || null;
  const academicLevel = String(body.academicLevel || "").trim().slice(0, 120) || null;
  const scheduledAt = new Date(body.scheduledAt);
  const durationMinutes = Math.max(15, Math.min(480, Math.round(Number(body.durationMinutes || 60))));
  const priceDa = Math.max(0, Math.round(Number(body.priceDa || 0)));
  const maxSeats = body.maxSeats ? Math.max(1, Math.round(Number(body.maxSeats))) : null;
  const meetLink = String(body.meetLink || "").trim() || null;
  const bookingDeadline = body.bookingDeadline ? new Date(body.bookingDeadline) : null;
  const status = body.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT";

  if (!title || !description || isNaN(scheduledAt.getTime())) return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
  if (subjectId) {
    const sub = await prisma.subject.findUnique({ where: { id: subjectId }, select: { id: true } });
    if (!sub) return NextResponse.json({ error: "INVALID_SUBJECT" }, { status: 400 });
  }

  const lesson = await prisma.liveLesson.create({
    data: { teacherId: teacher.id, subjectId, title, description, moduleName, academicLevel, scheduledAt, durationMinutes, priceDa, maxSeats, meetLink, bookingDeadline: bookingDeadline && !isNaN(bookingDeadline.getTime()) ? bookingDeadline : null, status },
    include: { subject: true },
  });
  return NextResponse.json({ lesson });
}
