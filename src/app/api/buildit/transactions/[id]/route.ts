import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getNumberSetting, calcCommission } from "@/lib/settings";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const body = await req.json();
  const action = String(body.action || "");
  const tx = await prisma.buildItTransaction.findUnique({ where: { id }, include: { course: true } });
  if (!tx) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const isAdmin = session.role === "ADMIN";
  const creator = await prisma.creatorProfile.findUnique({ where: { userId: session.userId } });
  const isCreator = !!creator && creator.id === tx.creatorId;
  const student = await prisma.studentProfile.findUnique({ where: { userId: session.userId } });
  const isStudent = !!student && student.id === tx.studentId;
  if (!isAdmin && !isCreator && !isStudent) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const data: any = {};
  if (action === "CONFIRM_PAYMENT") {
    if (!(isAdmin || isCreator)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    data.paymentStatus = "CONFIRMED"; data.status = "PAYMENT_CONFIRMED";
  } else if (action === "COMPLETE") {
    if (!(isAdmin || isCreator)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    if (tx.paymentStatus !== "CONFIRMED" && data.paymentStatus !== "CONFIRMED") return NextResponse.json({ error: "PAYMENT_NOT_CONFIRMED" }, { status: 400 });
    if (!tx.commissionRecorded) {
      const rate = typeof tx.commissionRate === "number" ? tx.commissionRate : await getNumberSetting("buildit_commission_percent", 20);
      const calc = calcCommission(tx.amountDa, rate);
      const enabled = (await prisma.platformSetting.findUnique({ where: { key: "buildit_monetization_enabled" } }))?.value !== "false";
      data.commissionRate = calc.commissionRate;
      data.commissionDa = enabled ? calc.commissionDa : 0;
      data.creatorNetDa = enabled ? calc.sellerNetDa : calc.amountDa;
      data.commissionRecorded = true;
    }
    data.status = "COMPLETED"; data.completedAt = new Date(); data.paymentStatus = "CONFIRMED";
  } else if (action === "CANCEL") {
    if (!(isAdmin || isCreator || isStudent)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    data.status = "CANCELLED";
  } else {
    return NextResponse.json({ error: "INVALID_ACTION" }, { status: 400 });
  }

  const updated = await prisma.buildItTransaction.update({ where: { id }, data });
  if (data.status === "COMPLETED") {
    await prisma.enrollment.upsert({
      where: { courseId_studentId: { courseId: tx.courseId, studentId: tx.studentId } },
      update: { status: "ACTIVE" },
      create: { courseId: tx.courseId, studentId: tx.studentId, status: "ACTIVE" },
    });
  }
  if (data.status === "CANCELLED") {
    await prisma.enrollment.updateMany({ where: { courseId: tx.courseId, studentId: tx.studentId, status: "PENDING_PAYMENT" }, data: { status: "CANCELLED" } });
  }
  return NextResponse.json({ transaction: updated });
}
