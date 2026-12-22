import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCommissionSettings, calcCommission } from "@/lib/settings";

function isValidDate(d: Date) { return !isNaN(d.getTime()); }
function isHHMM(v: string) { return /^\d{2}:\d{2}$/.test(v); }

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
  const { teacherId, subjectId, paymentMethod, note, lessonType, lessonFormat, requestedDate, requestedTime, durationMinutes } = body || {};

  if (!teacherId || !subjectId || !["CCP", "BARIDIMOB", "MANUAL"].includes(String(paymentMethod))) {
    return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
  }

  const teacher = await prisma.teacherProfile.findUnique({
    where: { id: teacherId },
    include: { user: true, subjects: true, tutoringProfile: { include: { slots: { where: { isActive: true } } } } },
  });
  if (!teacher || teacher.user.status !== "APPROVED") return NextResponse.json({ error: "TEACHER_NOT_AVAILABLE" }, { status: 400 });
  if (!teacher.subjects.some((s) => s.subjectId === subjectId)) return NextResponse.json({ error: "SUBJECT_NOT_ALLOWED" }, { status: 400 });
  if (paymentMethod === "CCP" && !teacher.ccp) return NextResponse.json({ error: "PAYMENT_NOT_CONFIGURED" }, { status: 400 });
  if (paymentMethod === "BARIDIMOB" && !teacher.baridimob) return NextResponse.json({ error: "PAYMENT_NOT_CONFIGURED" }, { status: 400 });

  const tp = teacher.tutoringProfile;
  const cleanLessonType = lessonType === "GROUP" ? "GROUP" : lessonType === "INDIVIDUAL" ? "INDIVIDUAL" : null;
  const cleanLessonFormat = lessonFormat === "ONLINE" ? "ONLINE" : lessonFormat === "IN_PERSON" ? "IN_PERSON" : null;
  const cleanDuration = Number.isFinite(Number(durationMinutes)) ? Math.min(240, Math.max(30, Math.round(Number(durationMinutes)))) : 60;

  let reqDate: Date | null = null;
  let reqTime: string | null = null;
  if (requestedDate) {
    const d = new Date(requestedDate);
    if (!isValidDate(d)) return NextResponse.json({ error: "INVALID_DATE" }, { status: 400 });
    reqDate = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  }
  if (requestedTime) {
    if (!isHHMM(String(requestedTime))) return NextResponse.json({ error: "INVALID_TIME" }, { status: 400 });
    reqTime = String(requestedTime);
  }

  // Server-side availability / double booking check when date+time provided
  if (reqDate && reqTime) {
    const start = new Date(`${reqDate.toISOString().slice(0, 10)}T${reqTime}:00.000Z`);
    const end = new Date(start.getTime() + cleanDuration * 60000);

    // prevent double booking for same teacher slot (PENDING/ACCEPTED)
    const existing = await prisma.booking.findMany({
      where: { teacherId, status: { in: ["PENDING", "ACCEPTED"] }, requestedDate: reqDate },
      select: { id: true, requestedTime: true, durationMinutes: true },
    });
    const conflict = existing.some((b) => {
      if (!b.requestedTime) return false;
      const bStart = new Date(`${reqDate.toISOString().slice(0, 10)}T${b.requestedTime}:00.000Z`);
      const bEnd = new Date(bStart.getTime() + (b.durationMinutes || 60) * 60000);
      return start < bEnd && end > bStart;
    });
    if (conflict) return NextResponse.json({ error: "SLOT_UNAVAILABLE" }, { status: 409 });

    // check against teacher availability slots when tutoring profile exists
    if (tp && tp.slots.length > 0) {
      const day = reqDate.getUTCDay();
      const fit = tp.slots.some((s) => s.isActive && s.dayOfWeek === day && s.startTime <= reqTime! && s.endTime >= end.toISOString().slice(11, 16));
      if (!fit) return NextResponse.json({ error: "OUTSIDE_AVAILABILITY" }, { status: 400 });
    }
  }

  // Price snapshot from teacher profile (server-side)
  let priceDa: number | null = null;
  if (tp) {
    if (cleanLessonType === "GROUP") priceDa = tp.priceGroup ?? tp.priceIndividual ?? null;
    else priceDa = tp.priceIndividual ?? tp.priceGroup ?? null;
  }
  // allow explicit price only if no profile price exists and is a safe positive int (manual/legacy)
  if (priceDa == null && body.priceDa != null) {
    const p = Number(body.priceDa);
    if (Number.isFinite(p) && p > 0 && p <= 1000000) priceDa = Math.round(p);
  }

  const settings = await getCommissionSettings();
  const commission = (settings.lessonsMonetizationEnabled && priceDa && priceDa > 0)
    ? calcCommission(priceDa, settings.lessonCommissionPercent)
    : { amountDa: priceDa || 0, commissionRate: settings.lessonCommissionPercent, commissionDa: 0, sellerNetDa: priceDa || 0 };

  const booking = await prisma.booking.create({
    data: {
      studentId: student.id,
      teacherId,
      subjectId,
      paymentMethod,
      note: note?.trim().slice(0, 1000) || null,
      status: "PENDING",
      lessonType: cleanLessonType,
      lessonFormat: cleanLessonFormat,
      requestedDate: reqDate,
      requestedTime: reqTime,
      durationMinutes: cleanDuration,
      priceDa: priceDa,
      commissionRate: priceDa ? commission.commissionRate : null,
      commissionDa: priceDa ? commission.commissionDa : null,
      teacherEarningsDa: priceDa ? commission.sellerNetDa : null,
      paymentStatus: "UNPAID",
    },
    include: { teacher: true, subject: true },
  });

  return NextResponse.json({ booking });
}
