import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await params;
  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      creator: { include: { user: { select: { id: true } } } },
      modules: { orderBy: { order: "asc" }, include: { lessons: { orderBy: { order: "asc" }, include: { resources: true } } } },
      reviews: { include: { student: { select: { firstName: true, lastName: true } } }, orderBy: { createdAt: "desc" }, take: 20 },
      _count: { select: { enrollments: true, reviews: true } },
    },
  });
  if (!course) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  let enrolled = false;
  let isOwner = false;
  let studentId: string | null = null;
  if (session) {
    const creator = await prisma.creatorProfile.findUnique({ where: { userId: session.userId } });
    isOwner = !!creator && creator.id === course.creatorId;
    const student = await prisma.studentProfile.findUnique({ where: { userId: session.userId } });
    if (student) {
      studentId = student.id;
      const enr = await prisma.enrollment.findUnique({ where: { courseId_studentId: { courseId: id, studentId: student.id } } });
      enrolled = !!enr && enr.status === "ACTIVE";
    }
  }

  const canSeeContent = enrolled || isOwner;
  const safeCourse = {
    ...course,
    modules: course.modules.map((m:any)=> ({
      ...m,
      lessons: m.lessons.map((l:any)=> canSeeContent || l.isPreview ? l : { id:l.id, title:l.title, order:l.order, isPreview:l.isPreview, durationMin:l.durationMin, locked:true })
    }))
  };

  let completedLessonIds: string[] = [];
  if (studentId) {
    const prog = await prisma.lessonProgress.findMany({ where: { studentId, lesson: { module: { courseId: id } } }, select: { lessonId: true } });
    completedLessonIds = prog.map(p=>p.lessonId);
  }

  return NextResponse.json({ course: safeCourse, enrolled, isOwner, completedLessonIds });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const creator = await prisma.creatorProfile.findUnique({ where: { userId: session.userId } });
  if (!creator) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const course = await prisma.course.findUnique({ where: { id } });
  if (!course || course.creatorId !== creator.id) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const body = await req.json();
  const data: any = {};
  if (typeof body.title === "string") data.title = body.title.trim().slice(0,140);
  if (typeof body.description === "string") data.description = body.description.trim().slice(0,5000);
  if (typeof body.category === "string") data.category = body.category.trim().slice(0,80);
  if (typeof body.level === "string" && ["BEGINNER","INTERMEDIATE","ADVANCED"].includes(body.level)) data.level = body.level;
  if (typeof body.thumbnailUrl === "string") data.thumbnailUrl = body.thumbnailUrl.trim() || null;
  if (typeof body.priceDa !== undefined) { const p=Math.max(0, Math.round(Number(body.priceDa)||0)); data.priceDa=p; data.isFree = p===0; }
  if (typeof body.isFree === "boolean") { data.isFree = body.isFree; if (body.isFree) data.priceDa = 0; }
  if (typeof body.learningGoals === "string") data.learningGoals = body.learningGoals.trim().slice(0,3000) || null;
  if (typeof body.targetAudience === "string") data.targetAudience = body.targetAudience.trim().slice(0,2000) || null;
  if (typeof body.requirements === "string") data.requirements = body.requirements.trim().slice(0,2000) || null;
  if (typeof body.status === "string" && ["DRAFT","PUBLISHED"].includes(body.status)) data.status = body.status;

  const updated = await prisma.course.update({ where: { id }, data });
  return NextResponse.json({ course: updated });
}
