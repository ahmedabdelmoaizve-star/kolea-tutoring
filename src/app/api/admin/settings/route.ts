import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCommissionSettings } from "@/lib/settings";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const settings = await getCommissionSettings();
  return NextResponse.json({ settings });
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const body = await req.json();
  const lesson = Number(body.lessonCommissionPercent);
  const passit = Number(body.passitCommissionPercent);
  const lessonsEnabled = body.lessonsMonetizationEnabled !== false;
  const passitEnabled = body.passitMonetizationEnabled !== false;
  if (!Number.isFinite(lesson) || lesson < 0 || lesson > 100) return NextResponse.json({ error: "INVALID_LESSON_COMMISSION" }, { status: 400 });
  if (!Number.isFinite(passit) || passit < 0 || passit > 100) return NextResponse.json({ error: "INVALID_PASSIT_COMMISSION" }, { status: 400 });

  await Promise.all([
    prisma.platformSetting.upsert({ where: { key: "lesson_commission_percent" }, update: { value: String(lesson) }, create: { key: "lesson_commission_percent", value: String(lesson) } }),
    prisma.platformSetting.upsert({ where: { key: "passit_commission_percent" }, update: { value: String(passit) }, create: { key: "passit_commission_percent", value: String(passit) } }),
    prisma.platformSetting.upsert({ where: { key: "lessons_monetization_enabled" }, update: { value: String(lessonsEnabled) }, create: { key: "lessons_monetization_enabled", value: String(lessonsEnabled) } }),
    prisma.platformSetting.upsert({ where: { key: "passit_monetization_enabled" }, update: { value: String(passitEnabled) }, create: { key: "passit_monetization_enabled", value: String(passitEnabled) } }),
  ]);

  const settings = await getCommissionSettings();
  return NextResponse.json({ settings });
}
