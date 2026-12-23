import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; commentId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id, commentId } = await params;
  const comment = await prisma.teacherPostComment.findUnique({ where: { id: commentId }, include: { post: true } });
  if (!comment || comment.postId !== id) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  const teacher = session.role === "TEACHER" ? await prisma.teacherProfile.findUnique({ where: { userId: session.userId } }) : null;
  const isOwner = comment.authorId === session.userId;
  const isTeacherPostOwner = !!teacher && teacher.id === comment.post.teacherId;
  if (!isOwner && !isTeacherPostOwner && session.role !== "ADMIN") return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  await prisma.teacherPostComment.delete({ where: { id: commentId } });
  return NextResponse.json({ ok: true });
}
