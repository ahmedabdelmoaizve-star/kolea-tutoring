import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

async function assertOwner(courseId: string, userId: string) {
  const creator = await prisma.creatorProfile.findUnique({ where: { userId } });
  if (!creator) return null;
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course || course.creatorId !== creator.id) return null;
  return { creator, course };
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const ok = await assertOwner(id, session.userId);
  if (!ok) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const body = await req.json();
  const type = body.type || "module";

  if (type === "module") {
    const count = await prisma.courseModule.count({ where: { courseId: id } });
    const mod = await prisma.courseModule.create({ data: { courseId: id, title: String(body.title || "Module").trim().slice(0,140), order: Number(body.order ?? count) } });
    return NextResponse.json({ module: mod });
  }

  if (type === "lesson") {
    const moduleId = String(body.moduleId || "");
    const mod = await prisma.courseModule.findUnique({ where: { id: moduleId } });
    if (!mod || mod.courseId !== id) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    const count = await prisma.lesson.count({ where: { moduleId } });
    const lesson = await prisma.lesson.create({
      data: {
        moduleId,
        title: String(body.title || "Lesson").trim().slice(0,140),
        content: String(body.content || "").trim().slice(0,20000) || null,
        videoUrl: String(body.videoUrl || "").trim() || null,
        isPreview: !!body.isPreview,
        durationMin: body.durationMin ? Math.max(0, Math.round(Number(body.durationMin))) : null,
        order: Number(body.order ?? count),
      }
    });
    return NextResponse.json({ lesson });
  }

  return NextResponse.json({ error: "INVALID_TYPE" }, { status: 400 });
}
