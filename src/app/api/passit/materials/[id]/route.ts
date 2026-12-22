import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { materialInclude } from "@/lib/passit";

async function requireOwner(id: string) {
  const session = await getSession();
  if (!session || session.role !== "STUDENT") return null;
  const me = await prisma.studentProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
  if (!me) return null;
  const material = await prisma.material.findUnique({ where: { id } });
  if (!material || material.ownerId !== me.id) return null;
  return material;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const material = await prisma.material.findUnique({ where: { id }, include: materialInclude() });
  if (!material || material.status === "REMOVED") return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  return NextResponse.json({ material });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const current = await requireOwner(id);
  if (!current) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const fd = await req.formData();
  const data: any = {};

  const title = String(fd.get("title") || "").trim();
  const description = String(fd.get("description") || "").trim();
  const subjectId = String(fd.get("subjectId") || "").trim();
  const academicLevel = String(fd.get("academicLevel") || "").trim();
  const materialType = String(fd.get("materialType") || "").trim();
  const deliveryMethod = String(fd.get("deliveryMethod") || "").trim();
  const contactInfo = String(fd.get("contactInfo") || "").trim();
  const status = String(fd.get("status") || "").trim();

  if (title) data.title = title;
  if (description) data.description = description;
  if (academicLevel) data.academicLevel = academicLevel;
  if (materialType) data.materialType = materialType;
  if (fd.has("deliveryMethod")) data.deliveryMethod = deliveryMethod || null;
  if (fd.has("contactInfo")) data.contactInfo = contactInfo || null;
  if (["ACTIVE", "PAUSED", "REMOVED"].includes(status)) data.status = status;
  if (subjectId) {
    const subject = await prisma.subject.findUnique({ where: { id: subjectId }, select: { id: true } });
    if (!subject) return NextResponse.json({ error: "INVALID_SUBJECT" }, { status: 400 });
    data.subjectId = subjectId;
  }
  if (!current.isFree && fd.has("price")) {
    const price = Number.parseInt(String(fd.get("price") || ""), 10);
    if (!Number.isFinite(price) || price < 0) return NextResponse.json({ error: "INVALID_PRICE" }, { status: 400 });
    data.price = price;
  }

  const material = await prisma.material.update({ where: { id }, data, include: materialInclude() });
  return NextResponse.json({ material });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const current = await requireOwner(id);
  if (!current) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  await prisma.material.update({ where: { id }, data: { status: "REMOVED" } });
  return NextResponse.json({ ok: true });
}
