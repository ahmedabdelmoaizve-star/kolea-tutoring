import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { resolvePhotoUrl } from "@/lib/photo";
import { INSTITUTIONS, ACADEMIC_YEARS } from "@/lib/constants";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "TEACHER") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const profile = await prisma.teacherProfile.findUnique({
    where: { userId: session.userId },
    include: { subjects: { include: { subject: true } }, socialAccounts: true, transcripts: { include: { subject: true } }, user: { select: { status: true, email: true } } },
  });
  return NextResponse.json({ profile });
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "TEACHER") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  try {
    const form = await req.formData();
    const firstName = String(form.get("firstName") || "").trim();
    const lastName = String(form.get("lastName") || "").trim();
    const institution = String(form.get("institution") || "");
    const academicYear = String(form.get("academicYear") || "");
    const bio = String(form.get("bio") || "").trim();
    const experience = String(form.get("experience") || "").trim();
    const ccp = String(form.get("ccp") || "").trim();
    const baridimob = String(form.get("baridimob") || "").trim();
    const photo = form.get("photo") as File | null;
    const socialRaw = String(form.get("socials") || "[]");

    if (!firstName || !lastName) return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
    if (institution && !INSTITUTIONS.includes(institution as any)) return NextResponse.json({ error: "INVALID_INSTITUTION" }, { status: 400 });
    if (academicYear && !ACADEMIC_YEARS.includes(academicYear as any)) return NextResponse.json({ error: "INVALID_YEAR" }, { status: 400 });

    const data: any = { firstName, lastName, bio, experience, ccp: ccp || null, baridimob: baridimob || null };
    if (institution) data.institution = institution;
    if (academicYear) data.academicYear = academicYear;
    const photoUrl = await resolvePhotoUrl(photo, String(form.get("photoData") || ""));
    if (photoUrl) data.photoUrl = photoUrl;

    const profile = await prisma.teacherProfile.update({ where: { userId: session.userId }, data });

    // socials
    let socials: { platform: string; url: string }[] = [];
    try { socials = JSON.parse(socialRaw); } catch {}
    const allowed = new Set(["facebook", "instagram", "whatsapp", "telegram", "linkedin"]);
    await prisma.socialAccount.deleteMany({ where: { teacherId: profile.id } });
    for (const s of socials) {
      if (!s || !allowed.has(s.platform) || !s.url?.trim()) continue;
      await prisma.socialAccount.create({ data: { teacherId: profile.id, platform: s.platform, url: s.url.trim() } });
    }

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    if (e?.message === "INVALID_FILE_TYPE" || e?.message === "FILE_TOO_LARGE") {
      return NextResponse.json({ error: e.message }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
