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
  const rating = Math.max(1, Math.min(5, Math.round(Number(body.rating || 0))));
  const comment = String(body.comment || "").trim().slice(0, 1000) || null;
  const review = await prisma.courseReview.upsert({
    where: { courseId_studentId: { courseId: id, studentId: student.id } },
    update: { rating, comment },
    create: { courseId: id, studentId: student.id, rating, comment },
  });
  return NextResponse.json({ review });
}
