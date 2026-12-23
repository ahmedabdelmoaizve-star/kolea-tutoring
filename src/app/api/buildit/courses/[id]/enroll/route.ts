import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getNumberSetting, calcCommission } from "@/lib/settings";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session || session.role !== "STUDENT") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const student = await prisma.studentProfile.findUnique({ where: { userId: session.userId } });
  if (!student) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  const course = await prisma.course.findUnique({ where: { id }, include: { creator: true } });
  if (!course || course.status !== "PUBLISHED") return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const existing = await prisma.enrollment.findUnique({ where: { courseId_studentId: { courseId: id, studentId: student.id } } });
  if (existing && existing.status === "ACTIVE") return NextResponse.json({ enrollment: existing, already:true });

  if (course.isFree || course.priceDa <= 0) {
    const enrollment = await prisma.enrollment.upsert({
      where: { courseId_studentId: { courseId: id, studentId: student.id } },
      update: { status: "ACTIVE" },
      create: { courseId: id, studentId: student.id, status: "ACTIVE" },
    });
    return NextResponse.json({ enrollment });
  }

  const rate = await getNumberSetting("buildit_commission_percent", 20);
  const calc = calcCommission(course.priceDa, rate);
  const enabled = (await prisma.platformSetting.findUnique({ where: { key: "buildit_monetization_enabled" } }))?.value !== "false";
  const commissionDa = enabled ? calc.commissionDa : 0;
  const creatorNetDa = enabled ? calc.sellerNetDa : calc.amountDa;

  const tx = await prisma.buildItTransaction.create({
    data: {
      courseId: id,
      studentId: student.id,
      creatorId: course.creatorId,
      amountDa: calc.amountDa,
      commissionRate: calc.commissionRate,
      commissionDa,
      creatorNetDa,
      status: "AWAITING_PAYMENT",
      paymentMethod: "MANUAL",
      paymentStatus: "AWAITING_CONFIRMATION",
    },
  });

  const enrollment = await prisma.enrollment.upsert({
    where: { courseId_studentId: { courseId: id, studentId: student.id } },
    update: { status: "PENDING_PAYMENT" },
    create: { courseId: id, studentId: student.id, status: "PENDING_PAYMENT" },
  });

  return NextResponse.json({ enrollment, transaction: tx, manualPayment: true });
}
