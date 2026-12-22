import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

async function requireOwner(id: string) {
  const session = await getSession();
  if (!session || session.role !== "STUDENT") return null;
  const me = await prisma.studentProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
  if (!me) return null;
  const want = await prisma.wantRequest.findUnique({ where: { id } });
  if (!want || want.requesterId !== me.id) return null;
  return want;
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const current = await requireOwner(id);
  if (!current) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const data: any = {};

  if (typeof body.title === "string" && body.title.trim()) data.title = body.title.trim();
  if (typeof body.chapter === "string") data.chapter = body.chapter.trim() || null;
  if (typeof body.academicLevel === "string" && body.academicLevel.trim()) data.academicLevel = body.academicLevel.trim();
  if (typeof body.materialType === "string" && body.materialType.trim()) data.materialType = body.materialType.trim();
  if (typeof body.description === "string" && body.description.trim()) data.description = body.description.trim();
  if (typeof body.contactPref === "string") data.contactPref = body.contactPref.trim() || null;
  if (body.budget !== undefined) {
    const raw = String(body.budget ?? "").trim();
    data.budget = raw === "" ? null : (Number.isFinite(Number.parseInt(raw, 10)) ? Number.parseInt(raw, 10) : current.budget);
  }
  if (typeof body.subjectId === "string" && body.subjectId.trim()) {
    const subject = await prisma.subject.findUnique({ where: { id: body.subjectId.trim() }, select: { id: true } });
    if (!subject) return NextResponse.json({ error: "INVALID_SUBJECT" }, { status: 400 });
    data.subjectId = subject.id;
  }
  if (["ACTIVE", "FULFILLED", "REMOVED"].includes(body.status)) {
    data.status = body.status;
  }

  const want = await prisma.wantRequest.update({
    where: { id },
    data,
    include: {
      requester: { select: { id: true, firstName: true, lastName: true, institution: true, academicYear: true } },
      subject: { select: { id: true, slug: true, nameFr: true, nameAr: true } },
    },
  });

  return NextResponse.json({ want });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const current = await requireOwner(id);
  if (!current) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  await prisma.wantRequest.update({ where: { id }, data: { status: "REMOVED" } });
  return NextResponse.json({ ok: true });
}
