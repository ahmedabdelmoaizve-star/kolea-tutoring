import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCommissionSettings, calcCommission } from "@/lib/settings";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const teacherId = searchParams.get("teacherId");
  const where: any = {};
  if (teacherId) where.teacherId = teacherId;
  const posts = await prisma.teacherPost.findMany({
    where,
    include: {
      teacher: { select: { id:true, firstName:true,lastName:true,photoUrl:true, userId:true } },
      liveLesson: { include: { subject:true, _count:{select:{bookings:true}} } },
      _count: { select: { comments: true, reactions: true } },
      comments: { include: { author: { select: { id:true, role:true, studentProfile:{select:{firstName:true,lastName:true}}, teacherProfile:{select:{firstName:true,lastName:true}} } } }, orderBy: { createdAt: "asc" }, take: 50 },
      reactions: { select: { userId:true, type:true } },
    },
    orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
    take: 100,
  });
  return NextResponse.json({ posts });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "TEACHER") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const teacher = await prisma.teacherProfile.findUnique({ where: { userId: session.userId }, include:{ user:true } });
  if (!teacher || teacher.user.status !== "APPROVED") return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const body = await req.json();
  const type = ["POST","QUESTION","ANNOUNCEMENT","LESSON"].includes(body.type) ? body.type : "POST";
  const title = String(body.title || "").trim().slice(0,160) || null;
  const content = String(body.content || "").trim().slice(0,5000);
  if (!content) return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });

  let liveLessonId: string | null = null;
  if (type === "LESSON" && body.lesson) {
    const l = body.lesson;
    const scheduledAt = new Date(l.scheduledAt);
    if (!l.title || !l.description || isNaN(scheduledAt.getTime())) return NextResponse.json({ error: "INVALID_LESSON" }, { status: 400 });
    const priceDa = Math.max(0, Math.round(Number(l.priceDa||0)));
    const settings = await getCommissionSettings();
    // commission snapshot stored on booking, lesson stores price
    const lesson = await prisma.liveLesson.create({
      data: {
        teacherId: teacher.id,
        subjectId: l.subjectId || null,
        title: String(l.title).trim().slice(0,160),
        description: String(l.description).trim().slice(0,4000),
        moduleName: String(l.moduleName||"").trim().slice(0,160) || null,
        academicLevel: String(l.academicLevel||"").trim().slice(0,120) || null,
        scheduledAt,
        durationMinutes: Math.max(15, Math.min(480, Math.round(Number(l.durationMinutes||60)))),
        priceDa,
        maxSeats: l.maxSeats ? Math.max(1, Math.round(Number(l.maxSeats))) : null,
        meetLink: String(l.meetLink||"").trim() || null,
        bookingDeadline: l.bookingDeadline ? new Date(l.bookingDeadline) : null,
        status: l.publishLesson ? "PUBLISHED" : "DRAFT",
      }
    });
    liveLessonId = lesson.id;
  }

  const post = await prisma.teacherPost.create({
    data: { teacherId: teacher.id, type, title, content, imageUrl: String(body.imageUrl||"").trim() || null, isPinned: !!body.isPinned, liveLessonId },
    include: { liveLesson: { include: { subject:true, _count:{select:{bookings:true}} } }, teacher: { select: { id:true, firstName:true,lastName:true,photoUrl:true } } },
  });

  // notify followers/interactors could be added later; keep simple
  return NextResponse.json({ post });
}
