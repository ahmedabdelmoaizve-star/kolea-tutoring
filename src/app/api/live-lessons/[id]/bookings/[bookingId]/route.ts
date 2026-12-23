import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCommissionSettings, calcCommission } from "@/lib/settings";

async function notify(userId: string, type: string, title: string, body?: string, href?: string) {
  try { await prisma.notification.create({ data: { userId, type, title, body: body || null, href: href || null } }); } catch {}
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; bookingId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id, bookingId } = await params;
  const booking = await prisma.liveLessonBooking.findUnique({ where: { id: bookingId }, include: { lesson: { include: { teacher: true } }, student: { include: { user: true } } } });
  if (!booking || booking.lessonId !== id) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const body = await req.json();
  const action = String(body.action || "");

  const teacher = session.role === "TEACHER" ? await prisma.teacherProfile.findUnique({ where: { userId: session.userId } }) : null;
  const isTeacherOwner = !!teacher && teacher.id === booking.lesson.teacherId;
  const student = session.role === "STUDENT" ? await prisma.studentProfile.findUnique({ where: { userId: session.userId } }) : null;
  const isStudentOwner = !!student && student.id === booking.studentId;
  const isAdmin = session.role === "ADMIN";
  if (!isTeacherOwner && !isStudentOwner && !isAdmin) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const data: any = {};

  if (action === "CONFIRM_PAYMENT") {
    if (!isTeacherOwner && !isAdmin) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    if (booking.paymentStatus === "CONFIRMED") return NextResponse.json({ booking });
    data.paymentStatus = "CONFIRMED";
    data.paidAt = new Date();
    if (booking.status === "PENDING_PAYMENT") data.status = "PAID";
    // record commission once
    if (!booking.commissionRecorded && booking.amountDa > 0) {
      const settings = await getCommissionSettings();
      const commission = settings.lessonsMonetizationEnabled ? calcCommission(booking.amountDa, settings.lessonCommissionPercent) : { amountDa: booking.amountDa, commissionRate: settings.lessonCommissionPercent, commissionDa: 0, sellerNetDa: booking.amountDa };
      data.commissionRate = commission.commissionRate;
      data.commissionDa = commission.commissionDa;
      data.teacherNetDa = commission.sellerNetDa;
      data.commissionRecorded = true;
    } else if (!booking.commissionRecorded) {
      data.commissionRecorded = true;
      data.commissionDa = 0;
      data.teacherNetDa = 0;
    }
  } else if (action === "APPROVE") {
    if (!isTeacherOwner && !isAdmin) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    if (booking.paymentStatus !== "CONFIRMED" && booking.amountDa > 0) return NextResponse.json({ error: "PAYMENT_NOT_CONFIRMED" }, { status: 400 });
    data.status = "APPROVED";
    data.approvedAt = new Date();
  } else if (action === "REJECT") {
    if (!isTeacherOwner && !isAdmin) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    data.status = "REJECTED";
  } else if (action === "CANCEL") {
    if (!isStudentOwner && !isTeacherOwner && !isAdmin) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    data.status = "CANCELLED";
  } else {
    return NextResponse.json({ error: "INVALID_ACTION" }, { status: 400 });
  }

  const updated = await prisma.liveLessonBooking.update({ where: { id: bookingId }, data });
  if (action === "CONFIRM_PAYMENT") await notify(booking.student.userId, "LIVE_LESSON_PAYMENT_CONFIRMED", "Payment confirmed", `Your payment for "${booking.lesson.title}" was confirmed.`, "/dashboard/student");
  if (action === "APPROVE") await notify(booking.student.userId, "LIVE_LESSON_APPROVED", "Access approved", `You are approved for "${booking.lesson.title}". The meeting link will be available in your dashboard.`, "/dashboard/student");
  if (action === "REJECT") await notify(booking.student.userId, "LIVE_LESSON_REJECTED", "Booking update", `Your booking for "${booking.lesson.title}" was not approved.`, "/dashboard/student");

  return NextResponse.json({ booking: updated });
}
