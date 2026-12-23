import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const profile = await prisma.creatorProfile.findUnique({ where: { userId: session.userId }, include: { courses: { orderBy: { createdAt: "desc" } } } });
  return NextResponse.json({ profile });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const body = await req.json();
  const displayName = String(body.displayName || "").trim().slice(0, 80);
  if (!displayName) return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
  const data = {
    displayName,
    bio: String(body.bio || "").trim().slice(0, 2000) || null,
    skills: String(body.skills || "").trim().slice(0, 500) || null,
    expertise: String(body.expertise || "").trim().slice(0, 500) || null,
    photoUrl: String(body.photoUrl || "").trim() || null,
    coverUrl: String(body.coverUrl || "").trim() || null,
  };
  const profile = await prisma.creatorProfile.upsert({
    where: { userId: session.userId },
    update: data,
    create: { userId: session.userId, ...data },
    include: { courses: true },
  });
  return NextResponse.json({ profile });
}
