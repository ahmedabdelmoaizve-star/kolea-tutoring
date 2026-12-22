import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { materialInclude } from "@/lib/passit";

async function studentId() {
  const session = await getSession();
  if (!session || session.role !== "STUDENT") return null;
  const me = await prisma.studentProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
  return me?.id || null;
}

export async function GET() {
  const me = await studentId();
  if (!me) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const rows = await prisma.savedMaterial.findMany({
    where: { studentId: me, material: { status: { not: "REMOVED" } } },
    include: { material: { include: materialInclude() } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    savedIds: rows.map((r) => r.materialId),
    materials: rows.map((r) => r.material),
  });
}

export async function POST(req: NextRequest) {
  const me = await studentId();
  if (!me) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const materialId = String(body.materialId || "").trim();
  if (!materialId) return NextResponse.json({ error: "MISSING_MATERIAL" }, { status: 400 });

  const existing = await prisma.savedMaterial.findUnique({
    where: { studentId_materialId: { studentId: me, materialId } },
  });

  if (existing) {
    await prisma.savedMaterial.delete({ where: { id: existing.id } });
    return NextResponse.json({ saved: false });
  }

  const mat = await prisma.material.findUnique({ where: { id: materialId }, select: { id: true } });
  if (!mat) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  await prisma.savedMaterial.create({ data: { studentId: me, materialId } });
  return NextResponse.json({ saved: true }, { status: 201 });
}
