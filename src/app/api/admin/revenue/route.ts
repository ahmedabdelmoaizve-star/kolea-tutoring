import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCommissionSettings } from "@/lib/settings";

function monthKey(d: Date) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const settings = await getCommissionSettings();

  const [lessonAgg, lessonCompleted, lessonPending, passitAgg, passitCompleted, passitPending, recentLessons, recentPassit, builditAgg, builditCompleted, builditPending] = await Promise.all([
    prisma.booking.aggregate({
      where: { status: "COMPLETED", commissionRecorded: true },
      _sum: { priceDa: true, commissionDa: true, teacherEarningsDa: true },
      _count: { _all: true },
    }),
    prisma.booking.count({ where: { status: "COMPLETED" } }),
    prisma.booking.count({ where: { status: { in: ["PENDING", "ACCEPTED"] } } }),
    prisma.marketplaceTransaction.aggregate({
      where: { status: "COMPLETED", commissionRecorded: true },
      _sum: { agreedPriceDa: true, commissionDa: true, sellerNetDa: true },
      _count: { _all: true },
    }),
    prisma.marketplaceTransaction.count({ where: { status: "COMPLETED" } }),
    prisma.marketplaceTransaction.count({ where: { status: { in: ["PENDING", "AWAITING_PAYMENT", "PAYMENT_CONFIRMED", "AWAITING_DELIVERY", "DISPUTED"] } } }),
    prisma.booking.findMany({
      where: { status: "COMPLETED", completedAt: { not: null } },
      select: { completedAt: true, priceDa: true, commissionDa: true, teacherEarningsDa: true },
      orderBy: { completedAt: "desc" },
      take: 500,
    }),
    prisma.marketplaceTransaction.findMany({
      where: { status: "COMPLETED", completedAt: { not: null } },
      select: { completedAt: true, agreedPriceDa: true, commissionDa: true, sellerNetDa: true },
      orderBy: { completedAt: "desc" },
      take: 500,
    }),
    prisma.buildItTransaction.aggregate({ where: { status: "COMPLETED", commissionRecorded: true }, _sum: { amountDa: true, commissionDa: true, creatorNetDa: true }, _count: { _all: true } }),
    prisma.buildItTransaction.count({ where: { status: "COMPLETED" } }),
    prisma.buildItTransaction.count({ where: { status: { in: ["PENDING","AWAITING_PAYMENT","PAYMENT_CONFIRMED"] } } }),
  ]);

  const byMonth: Record<string, { month: string; lessons: number; passit: number; lessonCommission: number; passitCommission: number }> = {};
  for (const r of recentLessons) {
    const k = monthKey(r.completedAt!);
    byMonth[k] ||= { month: k, lessons: 0, passit: 0, lessonCommission: 0, passitCommission: 0 };
    byMonth[k].lessons += r.priceDa || 0;
    byMonth[k].lessonCommission += r.commissionDa || 0;
  }
  for (const r of recentPassit) {
    const k = monthKey(r.completedAt!);
    byMonth[k] ||= { month: k, lessons: 0, passit: 0, lessonCommission: 0, passitCommission: 0 };
    byMonth[k].passit += r.agreedPriceDa || 0;
    byMonth[k].passitCommission += r.commissionDa || 0;
  }
  const monthly = Object.values(byMonth).sort((a, b) => a.month.localeCompare(b.month)).slice(-12);

  return NextResponse.json({
    settings,
    lessons: {
      completedCount: lessonCompleted,
      pendingCount: lessonPending,
      totalRevenue: lessonAgg._sum.priceDa || 0,
      totalCommission: lessonAgg._sum.commissionDa || 0,
      teacherEarnings: lessonAgg._sum.teacherEarningsDa || 0,
      completedRecorded: lessonAgg._count._all || 0,
    },
    passit: {
      completedCount: passitCompleted,
      pendingCount: passitPending,
      totalRevenue: passitAgg._sum.agreedPriceDa || 0,
      totalCommission: passitAgg._sum.commissionDa || 0,
      sellerEarnings: passitAgg._sum.sellerNetDa || 0,
      completedRecorded: passitAgg._count._all || 0,
    },
    buildit: {
      completedCount: builditCompleted,
      pendingCount: builditPending,
      totalRevenue: builditAgg._sum.amountDa || 0,
      totalCommission: builditAgg._sum.commissionDa || 0,
      creatorEarnings: builditAgg._sum.creatorNetDa || 0,
      completedRecorded: builditAgg._count._all || 0,
    },
    monthly,
  });
}
