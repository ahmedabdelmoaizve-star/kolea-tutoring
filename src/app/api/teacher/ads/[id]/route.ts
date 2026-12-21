import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

async function ownAd(adId: string, userId: string) {
  const ad = await prisma.advertisement.findUnique({ where: { id: adId }, include: { teacher: true } });
  if (!ad || ad.teacher.userId !== userId) return null;
  return ad;
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "TEACHER") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await params;
  const ad = await ownAd(id, session.userId);
  if (!ad) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  const body = await req.json();
  const { subjectId, title, description, experience, method, availability, contactInfo, isActive } = body || {};
  if (!description?.trim()) return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
  // ensure subject belongs to teacher
  if (subjectId && subjectId !== ad.subjectId) {
    const owns = await prisma.teacherSubject.findFirst({ where: { teacherId: ad.teacherId, subjectId } });
    if (!owns) return NextResponse.json({ error: "SUBJECT_NOT_ALLOWED" }, { status: 400 });
  }
  const updated = await prisma.advertisement.update({
    where: { id },
    data: {
      subjectId: subjectId || ad.subjectId,
      title: title?.trim() || null,
      description: description.trim(),
      experience: experience?.trim() || null,
      method: method?.trim() || null,
      availability: availability?.trim() || null,
      contactInfo: contactInfo?.trim() || null,
      ...(typeof isActive === "boolean" ? { isActive } : {}),
    },
  });
  return NextResponse.json({ ad: updated });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "TEACHER") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await params;
  const ad = await ownAd(id, session.userId);
  if (!ad) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  await prisma.advertisement.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
