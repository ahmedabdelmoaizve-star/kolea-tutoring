import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (session.role === "ADMIN") {
    const txs = await prisma.buildItTransaction.findMany({ include: { course: { select: { title: true } }, student: { select: { firstName: true, lastName: true } }, creator: { select: { displayName: true } } }, orderBy: { createdAt: "desc" }, take: 200 });
    return NextResponse.json({ transactions: txs });
  }
  const creator = await prisma.creatorProfile.findUnique({ where: { userId: session.userId } });
  if (creator) {
    const txs = await prisma.buildItTransaction.findMany({ where: { creatorId: creator.id }, include: { course: { select: { title: true } }, student: { select: { firstName: true, lastName: true } } }, orderBy: { createdAt: "desc" } });
    return NextResponse.json({ transactions: txs, role: "creator" });
  }
  const student = await prisma.studentProfile.findUnique({ where: { userId: session.userId } });
  if (student) {
    const txs = await prisma.buildItTransaction.findMany({ where: { studentId: student.id }, include: { course: { select: { title: true } }, creator: { select: { displayName: true } } }, orderBy: { createdAt: "desc" } });
    return NextResponse.json({ transactions: txs, role: "student" });
  }
  return NextResponse.json({ transactions: [] });
}
