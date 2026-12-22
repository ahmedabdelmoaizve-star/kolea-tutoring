import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCommissionSettings, calcCommission } from "@/lib/settings";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const rawStatus = String(body.status || "");
  // backward compat
  const status = rawStatus === "CONFIRMED" ? "ACCEPTED" : rawStatus;
  const allowed = ["ACCEPTED", "REJECTED", "CANCELLED", "COMPLETED", "PENDING"];
  if (!allowed.includes(status)) return NextResponse.json({ error: "INVALID_STATUS" }, { status: 400 });

  const booking = await prisma.booking.findUnique({ where: { id }, include: { teacher: true, student: true } });
  if (!booking) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const teacher = session.role === "TEACHER" ? await prisma.teacherProfile.findUnique({ where: { userId: session.userId } }) : null;
  const student = session.role === "STUDENT" ? await prisma.studentProfile.findUnique({ where: { userId: session.userId } }) : null;
  const isTeacherOwner = !!teacher && teacher.id === booking.teacherId;
  const isStudentOwner = !!student && student.id === booking.studentId;
  const isAdmin = session.role === "ADMIN";

  if (!isAdmin && !isTeacherOwner && !isStudentOwner) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  // role rules
  if (isStudentOwner && !isAdmin) {
    if (!["CANCELLED"].includes(status)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  if (isTeacherOwner && !isAdmin) {
    if (!["ACCEPTED", "REJECTED", "COMPLETED", "PENDING"].includes(status)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  // prevent invalid transitions
  if (booking.status === "COMPLETED" && status !== "COMPLETED") return NextResponse.json({ error: "INVALID_TRANSITION" }, { status: 400 });
  if (booking.status === "CANCELLED" && status !== "CANCELLED") return NextResponse.json({ error: "INVALID_TRANSITION" }, { status: 400 });

  const data: any = { status };

  // teacher can propose another date/time
  if (isTeacherOwner || isAdmin) {
    if (body.proposedDate) {
      const d = new Date(body.proposedDate);
      if (!isNaN(d.getTime())) data.proposedDate = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    }
    if (typeof body.proposedTime === "string" && /^\d{2}:\d{2}$/.test(body.proposedTime)) data.proposedTime = body.proposedTime;
    if (body.proposedDate === null) data.proposedDate = null;
    if (body.proposedTime === null) data.proposedTime = null;
  }

  // manual payment confirmation (teacher or admin) - explicit, not automatic
  if ((isTeacherOwner || isAdmin) && body.paymentStatus) {
    const ps = String(body.paymentStatus);
    if (["UNPAID", "AWAITING_CONFIRMATION", "CONFIRMED", "REFUNDED"].includes(ps)) {
      data.paymentStatus = ps;
      if (ps === "CONFIRMED") data.paymentConfirmedAt = new Date();
      if (ps !== "CONFIRMED") data.paymentConfirmedAt = null;
    }
  }

  // completion: only when accepted; commission recorded once; payment must be confirmed for paid lessons
  if (status === "COMPLETED") {
    if (booking.status !== "ACCEPTED" && booking.status !== "COMPLETED") return NextResponse.json({ error: "MUST_BE_ACCEPTED_FIRST" }, { status: 400 });
    const priceDa = booking.priceDa || 0;
    const paymentStatus = data.paymentStatus || booking.paymentStatus;
    if (priceDa > 0 && paymentStatus !== "CONFIRMED") return NextResponse.json({ error: "PAYMENT_NOT_CONFIRMED" }, { status: 400 });

    data.completedAt = booking.completedAt || new Date();

    if (priceDa > 0 && !booking.commissionRecorded) {
      const settings = await getCommissionSettings();
      // use stored rate if present (rate at booking time) to keep history stable
      const rate = typeof booking.commissionRate === "number" ? booking.commissionRate : settings.lessonCommissionPercent;
      const calc = calcCommission(priceDa, rate);
      data.commissionRate = calc.commissionRate;
      data.commissionDa = settings.lessonsMonetizationEnabled ? calc.commissionDa : 0;
      data.teacherEarningsDa = settings.lessonsMonetizationEnabled ? calc.sellerNetDa : calc.amountDa;
      data.commissionRecorded = true;
    } else if (priceDa <= 0) {
      data.commissionDa = 0;
      data.teacherEarningsDa = 0;
      data.commissionRecorded = true;
    }
  }

  // if cancelled, do not record commission
  if (status === "CANCELLED") {
    data.completedAt = null;
  }

  const updated = await prisma.booking.update({ where: { id }, data, include: { teacher: true, student: true, subject: true } });
  return NextResponse.json({ booking: updated });
}
