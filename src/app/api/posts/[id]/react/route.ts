import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await params;
  const post = await prisma.teacherPost.findUnique({ where: { id }, select: { id: true } });
  if (!post) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  const existing = await prisma.teacherPostReaction.findUnique({ where: { postId_userId: { postId: id, userId: session.userId } } });
  if (existing) {
    await prisma.teacherPostReaction.delete({ where: { postId_userId: { postId: id, userId: session.userId } } });
    return NextResponse.json({ liked: false });
  }
  await prisma.teacherPostReaction.create({ data: { postId: id, userId: session.userId, type: "LIKE" } });
  return NextResponse.json({ liked: true });
}
