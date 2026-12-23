import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCommissionSettings, calcCommission } from "@/lib/settings";

async function notify(userId: string, type: string, title: string, body?: string, href?: string) {
  try { await prisma.notification.create({ data: { userId, type, title, body: body || null, href: href || null } }); } catch {}
}

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "STUDENT") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const student = await prisma.studentProfile.findUnique({ where: { userId: session.userId } });
  if (!student) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  const { id } = await params;
  const lesson = await prisma.liveLesson.findUnique({ where: { id }, include: { teacher: { include: { user: true } }, bookings: { select: { id:true, status:true } } } });
  if (!lesson || lesson.status !== "PUBLISHED") return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  if (lesson.teacherId === student.id) return NextResponse.json({ error: "OWN_LESSON" }, { status: 400 });
  if (lesson.bookingDeadline && new Date() > lesson.bookingDeadline) return NextResponse.json({ error: "BOOKING_CLOSED" }, { status: 400 });
  if (new Date() > lesson.scheduledAt) return NextResponse.json({ error: "LESSON_PASSED" }, { status: 400 });
  if (lesson.maxSeats) {
    const activeCount = lesson.bookings.filter(b => !["CANCELLED","REJECTED"].includes(b.status)).length;
    if (activeCount >= lesson.maxSeats) return NextResponse.json({ error: "FULL" }, { status: 409 });
  }
  const existing = await prisma.liveLessonBooking.findUnique({ where: { lessonId_studentId: { lessonId: id, studentId: student.id } } });
  if (existing && !["CANCELLED","REJECTED"].includes(existing.status)) return NextResponse.json({ error: "ALREADY_BOOKED" }, { status: 409 });

  const settings = await getCommissionSettings();
  const priceDa = lesson.priceDa || 0;
  const commission = (settings.lessonsMonetizationEnabled && priceDa > 0) ? calcCommission(priceDa, settings.lessonCommissionPercent) : { amountDa: priceDa, commissionRate: settings.lessonCommissionPercent, commissionDa: 0, sellerNetDa: priceDa };

  const booking = await prisma.liveLessonBooking.upsert({
    where: { lessonId_studentId: { lessonId: id, studentId: student.id } },
    update: { status: "PENDING_PAYMENT", paymentStatus: "UNPAID", amountDa: priceDa, commissionRate: priceDa>0?commission.commissionRate:null, commissionDa: priceDa>0?commission.commissionDa:null, teacherNetDa: priceDa>0?commission.sellerNetDa:null },
    create: { lessonId: id, studentId: student.id, status: "PENDING_PAYMENT", paymentStatus: "UNPAID", paymentMethod: "MANUAL", amountDa: priceDa, commissionRate: priceDa>0?commission.commissionRate:null, commissionDa: priceDa>0?commission.commissionDa:null, teacherNetDa: priceDa>0?commission.sellerNetDa:null },
  });

  await notify(lesson.teacher.userId, "LIVE_LESSON_BOOKED", "New lesson booking", `${student.firstName} ${student.lastName} booked "${lesson.title}".`, "/dashboard/teacher");
  await notify(student.userId, "LIVE_LESSON_BOOKED_SELF", "Booking created", `Your booking for "${lesson.title}" was created. Complete payment to confirm your seat.`, "/dashboard/student");

  return NextResponse.json({ booking });
}
