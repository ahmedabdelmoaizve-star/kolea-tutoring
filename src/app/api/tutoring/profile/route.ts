import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

function toInt(v: any) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : null;
}

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "TEACHER") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const teacher = await prisma.teacherProfile.findUnique({ where: { userId: session.userId } });
  if (!teacher) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  const profile = await prisma.tutoringProfile.findUnique({
    where: { teacherId: teacher.id },
    include: { slots: { orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }] } },
  });
  return NextResponse.json({ profile });
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "TEACHER") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const teacher = await prisma.teacherProfile.findUnique({ where: { userId: session.userId } });
  if (!teacher) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const body = await req.json();
  const isActive = !!body.isActive;
  const title = String(body.title || "").trim().slice(0, 120) || null;
  const description = String(body.description || "").trim().slice(0, 2000) || null;
  const teachingMethod = String(body.teachingMethod || "").trim().slice(0, 2000) || null;
  const targetLevels = String(body.targetLevels || "").trim().slice(0, 300) || null;
  const availabilityNote = String(body.availabilityNote || "").trim().slice(0, 500) || null;
  const priceIndividual = toInt(body.priceIndividual);
  const priceGroup = toInt(body.priceGroup);
  const formatOnline = !!body.formatOnline;
  const formatInPerson = !!body.formatInPerson;
  if (isActive && !formatOnline && !formatInPerson) return NextResponse.json({ error: "FORMAT_REQUIRED" }, { status: 400 });
  if (priceIndividual != null && (priceIndividual < 0 || priceIndividual > 1000000)) return NextResponse.json({ error: "INVALID_PRICE" }, { status: 400 });
  if (priceGroup != null && (priceGroup < 0 || priceGroup > 1000000)) return NextResponse.json({ error: "INVALID_PRICE" }, { status: 400 });

  const slots = Array.isArray(body.slots) ? body.slots : [];
  const cleanSlots = slots
    .map((s: any) => ({
      dayOfWeek: Number(s.dayOfWeek),
      startTime: String(s.startTime || "").slice(0, 5),
      endTime: String(s.endTime || "").slice(0, 5),
      isActive: s.isActive !== false,
    }))
    .filter((s: any) => Number.isInteger(s.dayOfWeek) && s.dayOfWeek >= 0 && s.dayOfWeek <= 6 && /^\d{2}:\d{2}$/.test(s.startTime) && /^\d{2}:\d{2}$/.test(s.endTime) && s.startTime < s.endTime)
    .slice(0, 50);

  const profile = await prisma.tutoringProfile.upsert({
    where: { teacherId: teacher.id },
    update: { isActive, title, description, teachingMethod, targetLevels, availabilityNote, priceIndividual, priceGroup, formatOnline, formatInPerson },
    create: { teacherId: teacher.id, isActive, title, description, teachingMethod, targetLevels, availabilityNote, priceIndividual, priceGroup, formatOnline, formatInPerson },
  });

  await prisma.availabilitySlot.deleteMany({ where: { profileId: profile.id } });
  if (cleanSlots.length) {
    await prisma.availabilitySlot.createMany({ data: cleanSlots.map((s: any) => ({ ...s, profileId: profile.id })) });
  }

  const full = await prisma.tutoringProfile.findUnique({ where: { id: profile.id }, include: { slots: { orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }] } } });
  return NextResponse.json({ profile: full });
}
