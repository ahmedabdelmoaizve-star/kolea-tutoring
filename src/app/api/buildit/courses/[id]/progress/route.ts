import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session || session.role !== "STUDENT") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const student = await prisma.studentProfile.findUnique({ where: { userId: session.userId } });
  if (!student) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const enr = await prisma.enrollment.findUnique({ where: { courseId_studentId: { courseId: id, studentId: student.id } } });
  if (!enr || enr.status !== "ACTIVE") return NextResponse.json({ error: "NOT_ENROLLED" }, { status: 403 });

  const body = await req.json();
  const lessonId = String(body.lessonId || "");
  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId }, include: { module: true } });
  if (!lesson || lesson.module.courseId !== id) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const existing = await prisma.lessonProgress.findUnique({ where: { lessonId_studentId: { lessonId, studentId: student.id } } });
  if (existing) {
    await prisma.lessonProgress.delete({ where: { lessonId_studentId: { lessonId, studentId: student.id } } });
  } else {
    await prisma.lessonProgress.create({ data: { lessonId, studentId: student.id } });
  }

  const totalLessons = await prisma.lesson.count({ where: { module: { courseId: id } } });
  const done = await prisma.lessonProgress.count({ where: { studentId: student.id, lesson: { module: { courseId: id } } } });
  const pct = totalLessons ? Math.round((done / totalLessons) * 100) : 0;
  await prisma.enrollment.update({ where: { courseId_studentId: { courseId: id, studentId: student.id } }, data: { progressPct: pct, completedAt: pct === 100 ? new Date() : null } });

  return NextResponse.json({ progressPct: pct, completed: !existing });
}
