import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "TEACHER") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const profile = await prisma.teacherProfile.findUnique({ where: { userId: session.userId } });
  if (!profile) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  const ads = await prisma.advertisement.findMany({
    where: { teacherId: profile.id },
    include: { subject: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ ads });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "TEACHER") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (session.status !== "APPROVED") return NextResponse.json({ error: "NOT_APPROVED" }, { status: 403 });
  const profile = await prisma.teacherProfile.findUnique({ where: { userId: session.userId }, include: { subjects: true } });
  if (!profile) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  const body = await req.json();
  const { subjectId, title, description, experience, method, availability, contactInfo } = body || {};
  if (!subjectId || !description?.trim()) return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
  const teaches = profile.subjects.some((s) => s.subjectId === subjectId);
  if (!teaches) return NextResponse.json({ error: "SUBJECT_NOT_ALLOWED" }, { status: 400 });
  const ad = await prisma.advertisement.create({
    data: {
      teacherId: profile.id,
      subjectId,
      title: title?.trim() || null,
      description: description.trim(),
      experience: experience?.trim() || null,
      method: method?.trim() || null,
      availability: availability?.trim() || null,
      contactInfo: contactInfo?.trim() || null,
      isActive: true,
    },
  });
  return NextResponse.json({ ad });
}
