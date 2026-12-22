import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCommissionSettings, calcCommission } from "@/lib/settings";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "STUDENT" && session.role !== "ADMIN") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const action = String(body.action || "");

  const tx = await prisma.marketplaceTransaction.findUnique({ where: { id }, include: { material: true } });
  if (!tx) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  let isBuyer = false;
  let isSeller = false;
  if (session.role === "STUDENT") {
    const me = await prisma.studentProfile.findUnique({ where: { userId: session.userId } });
    if (!me) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    isBuyer = me.id === tx.buyerId;
    isSeller = me.id === tx.sellerId;
    if (!isBuyer && !isSeller) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  const isAdmin = session.role === "ADMIN";

  const data: any = {};

  // Negotiated price update before payment confirmation
  if (action === "SET_PRICE") {
    if (!(isSeller || isAdmin)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    if (!['PENDING','AWAITING_PAYMENT'].includes(tx.status)) return NextResponse.json({ error: "INVALID_TRANSITION" }, { status: 400 });
    if (tx.material.priceType !== "NEGOTIABLE") return NextResponse.json({ error: "NOT_NEGOTIABLE" }, { status: 400 });
    const p = Number(body.agreedPriceDa);
    if (!Number.isFinite(p) || p <= 0 || p > 10000000) return NextResponse.json({ error: "INVALID_PRICE" }, { status: 400 });
    const settings = await getCommissionSettings();
    const calc = calcCommission(Math.round(p), settings.passitCommissionPercent);
    data.agreedPriceDa = calc.amountDa;
    data.commissionRate = calc.commissionRate;
    data.commissionDa = settings.passitMonetizationEnabled ? calc.commissionDa : 0;
    data.sellerNetDa = settings.passitMonetizationEnabled ? calc.sellerNetDa : calc.amountDa;
  }
  else if (action === "CANCEL") {
    if (!(isBuyer || isSeller || isAdmin)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    if (["COMPLETED"].includes(tx.status)) return NextResponse.json({ error: "INVALID_TRANSITION" }, { status: 400 });
    data.status = "CANCELLED";
  }
  else if (action === "CONFIRM_PAYMENT") {
    // manual confirmation by seller or admin after receiving payment outside platform
    if (!(isSeller || isAdmin)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    if (["CANCELLED","COMPLETED"].includes(tx.status)) return NextResponse.json({ error: "INVALID_TRANSITION" }, { status: 400 });
    data.paymentStatus = "CONFIRMED";
    data.status = "AWAITING_DELIVERY";
  }
  else if (action === "MARK_AWAITING_PAYMENT") {
    if (!(isBuyer || isSeller || isAdmin)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    if (!['PENDING','AWAITING_PAYMENT'].includes(tx.status)) return NextResponse.json({ error: "INVALID_TRANSITION" }, { status: 400 });
    data.status = "AWAITING_PAYMENT";
    data.paymentStatus = "AWAITING_CONFIRMATION";
  }
  else if (action === "BUYER_CONFIRM_RECEIPT") {
    if (!(isBuyer || isAdmin)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    if (!['AWAITING_DELIVERY','PAYMENT_CONFIRMED','PENDING','AWAITING_PAYMENT'].includes(tx.status)) return NextResponse.json({ error: "INVALID_TRANSITION" }, { status: 400 });
    data.buyerConfirmedAt = new Date();
  }
  else if (action === "SELLER_CONFIRM_DELIVERY") {
    if (!(isSeller || isAdmin)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    if (!['AWAITING_DELIVERY','PAYMENT_CONFIRMED','PENDING','AWAITING_PAYMENT'].includes(tx.status)) return NextResponse.json({ error: "INVALID_TRANSITION" }, { status: 400 });
    data.sellerConfirmedAt = new Date();
  }
  else if (action === "COMPLETE") {
    if (!(isBuyer || isSeller || isAdmin)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    if (tx.status === "CANCELLED") return NextResponse.json({ error: "INVALID_TRANSITION" }, { status: 400 });
    const buyerConfirmedAt = data.buyerConfirmedAt || tx.buyerConfirmedAt;
    const sellerConfirmedAt = data.sellerConfirmedAt || tx.sellerConfirmedAt;
    const paymentConfirmed = (data.paymentStatus || tx.paymentStatus) === "CONFIRMED";
    if (!buyerConfirmedAt || !sellerConfirmedAt) return NextResponse.json({ error: "CONFIRMATIONS_REQUIRED" }, { status: 400 });
    if (!paymentConfirmed) return NextResponse.json({ error: "PAYMENT_NOT_CONFIRMED" }, { status: 400 });
    if (tx.commissionRecorded) {
      data.status = "COMPLETED";
      data.completedAt = tx.completedAt || new Date();
    } else {
      const settings = await getCommissionSettings();
      // use stored rate (rate at transaction creation)
      const rate = typeof tx.commissionRate === "number" ? tx.commissionRate : settings.passitCommissionPercent;
      const calc = calcCommission(tx.agreedPriceDa, rate);
      data.commissionRate = calc.commissionRate;
      data.commissionDa = settings.passitMonetizationEnabled ? calc.commissionDa : 0;
      data.sellerNetDa = settings.passitMonetizationEnabled ? calc.sellerNetDa : calc.amountDa;
      data.commissionRecorded = true;
      data.status = "COMPLETED";
      data.completedAt = new Date();
    }
  }
  else if (action === "DISPUTE") {
    if (!(isBuyer || isSeller || isAdmin)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    if (tx.status === "COMPLETED") return NextResponse.json({ error: "INVALID_TRANSITION" }, { status: 400 });
    data.status = "DISPUTED";
  }
  else {
    return NextResponse.json({ error: "INVALID_ACTION" }, { status: 400 });
  }

  // auto-complete when both confirmed and payment confirmed
  const merged = { ...tx, ...data };
  if (!merged.commissionRecorded && merged.buyerConfirmedAt && merged.sellerConfirmedAt && merged.paymentStatus === "CONFIRMED" && merged.status !== "COMPLETED" && merged.status !== "CANCELLED") {
    const settings = await getCommissionSettings();
    const rate = typeof merged.commissionRate === "number" ? merged.commissionRate : settings.passitCommissionPercent;
    const calc = calcCommission(merged.agreedPriceDa, rate);
    data.commissionRate = calc.commissionRate;
    data.commissionDa = settings.passitMonetizationEnabled ? calc.commissionDa : 0;
    data.sellerNetDa = settings.passitMonetizationEnabled ? calc.sellerNetDa : calc.amountDa;
    data.commissionRecorded = true;
    data.status = "COMPLETED";
    data.completedAt = new Date();
  }

  const updated = await prisma.marketplaceTransaction.update({
    where: { id },
    data,
    include: { material: { include: { subject: true } }, buyer: true, seller: true },
  });
  return NextResponse.json({ transaction: updated });
}
