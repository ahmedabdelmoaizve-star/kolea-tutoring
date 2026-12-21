import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await params;
  const { action } = await req.json();
  const map: Record<string, string> = { approve: "APPROVED", reject: "REJECTED", suspend: "SUSPENDED", activate: "APPROVED" };
  const status = map[action];
  if (!status) return NextResponse.json({ error: "INVALID_ACTION" }, { status: 400 });
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.role !== "TEACHER") return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  await prisma.user.update({ where: { id }, data: { status } });
  if (status !== "APPROVED") {
    // hide ads when not approved
    await prisma.advertisement.updateMany({ where: { teacher: { userId: id } }, data: { isActive: false } });
  }
  return NextResponse.json({ ok: true, status });
}
