import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCommissionSettings, calcCommission } from "@/lib/settings";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "STUDENT") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const student = await prisma.studentProfile.findUnique({ where: { userId: session.userId } });
  if (!student) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const { searchParams } = new URL(req.url);
  const role = searchParams.get("role"); // buyer | seller
  const where = role === "seller" ? { sellerId: student.id } : role === "buyer" ? { buyerId: student.id } : { OR: [{ buyerId: student.id }, { sellerId: student.id }] };

  const transactions = await prisma.marketplaceTransaction.findMany({
    where,
    include: {
      material: { include: { subject: true, files: { take: 1 } } },
      buyer: { select: { id: true, firstName: true, lastName: true } },
      seller: { select: { id: true, firstName: true, lastName: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return NextResponse.json({ transactions, studentId: student.id });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "STUDENT") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const buyer = await prisma.studentProfile.findUnique({ where: { userId: session.userId } });
  if (!buyer) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const body = await req.json();
  const materialId = String(body.materialId || "");
  if (!materialId) return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });

  const material = await prisma.material.findUnique({ where: { id: materialId }, include: { owner: true } });
  if (!material || material.status !== "ACTIVE") return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  if (material.isFree || material.priceType === "FREE") return NextResponse.json({ error: "FREE_MATERIAL" }, { status: 400 });
  if (material.ownerId === buyer.id) return NextResponse.json({ error: "OWN_MATERIAL" }, { status: 400 });

  // determine agreed price server-side
  let agreedPriceDa = 0;
  if (material.priceType === "FIXED") {
    agreedPriceDa = material.price || 0;
  } else {
    // negotiable: buyer proposes, but must be positive; final can be updated later by seller/buyer workflow
    const proposed = Number(body.agreedPriceDa);
    if (!Number.isFinite(proposed) || proposed <= 0 || proposed > 10000000) return NextResponse.json({ error: "INVALID_PRICE" }, { status: 400 });
    agreedPriceDa = Math.round(proposed);
  }
  if (agreedPriceDa <= 0) return NextResponse.json({ error: "INVALID_PRICE" }, { status: 400 });

  // prevent duplicate active transaction for same buyer/material
  const existing = await prisma.marketplaceTransaction.findFirst({
    where: {
      materialId,
      buyerId: buyer.id,
      status: { in: ["PENDING", "AWAITING_PAYMENT", "PAYMENT_CONFIRMED", "AWAITING_DELIVERY"] },
    },
  });
  if (existing) return NextResponse.json({ error: "ALREADY_EXISTS", transaction: existing }, { status: 409 });

  const settings = await getCommissionSettings();
  const calc = calcCommission(agreedPriceDa, settings.passitCommissionPercent);
  const commissionDa = settings.passitMonetizationEnabled ? calc.commissionDa : 0;
  const sellerNetDa = settings.passitMonetizationEnabled ? calc.sellerNetDa : calc.amountDa;

  const tx = await prisma.marketplaceTransaction.create({
    data: {
      materialId,
      buyerId: buyer.id,
      sellerId: material.ownerId,
      agreedPriceDa: calc.amountDa,
      commissionRate: calc.commissionRate,
      commissionDa,
      sellerNetDa,
      status: "PENDING",
      paymentMethod: "MANUAL",
      paymentStatus: "UNPAID",
      note: typeof body.note === "string" ? body.note.trim().slice(0, 1000) : null,
    },
    include: { material: { include: { subject: true } }, buyer: true, seller: true },
  });

  return NextResponse.json({ transaction: tx });
}
