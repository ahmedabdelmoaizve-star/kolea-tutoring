import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "TEACHER") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const teacher = await prisma.teacherProfile.findUnique({ where: { userId: session.userId } });
  if (!teacher) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const { id } = await params;
  const post = await prisma.teacherPost.findUnique({ where: { id } });
  if (!post || post.teacherId !== teacher.id) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const body = await req.json();
  const data: any = {};
  if (typeof body.title === "string") data.title = body.title.trim().slice(0,160) || null;
  if (typeof body.content === "string") data.content = body.content.trim().slice(0,5000);
  if (typeof body.isPinned === "boolean") data.isPinned = body.isPinned;
  if (typeof body.type === "string" && ["POST","QUESTION","ANNOUNCEMENT","LESSON"].includes(body.type)) data.type = body.type;
  const updated = await prisma.teacherPost.update({ where: { id }, data });
  return NextResponse.json({ post: updated });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "TEACHER") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const teacher = await prisma.teacherProfile.findUnique({ where: { userId: session.userId } });
  if (!teacher) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const { id } = await params;
  const post = await prisma.teacherPost.findUnique({ where: { id } });
  if (!post || post.teacherId !== teacher.id) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  await prisma.teacherPost.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
