import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

async function notify(userId: string, type: string, title: string, body?: string, href?: string) {
  try { await prisma.notification.create({ data: { userId, type, title, body: body || null, href: href || null } }); } catch {}
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await params;
  const post = await prisma.teacherPost.findUnique({ where: { id }, include: { teacher: true } });
  if (!post) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  const body = await req.json();
  const text = String(body.body || "").trim().slice(0, 2000);
  if (!text) return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
  const parentId = body.parentId ? String(body.parentId) : null;
  if (parentId) {
    const parent = await prisma.teacherPostComment.findUnique({ where: { id: parentId } });
    if (!parent || parent.postId !== id) return NextResponse.json({ error: "INVALID_PARENT" }, { status: 400 });
  }
  const comment = await prisma.teacherPostComment.create({ data: { postId: id, authorId: session.userId, body: text, parentId }, include: { author: { select: { id:true, role:true, studentProfile:{select:{firstName:true,lastName:true}}, teacherProfile:{select:{firstName:true,lastName:true}} } } } });

  // notifications
  if (post.teacher.userId !== session.userId) {
    await notify(post.teacher.userId, "POST_COMMENT", "New comment on your post", text.slice(0,120), "/dashboard/teacher");
  }
  if (parentId) {
    const parent = await prisma.teacherPostComment.findUnique({ where: { id: parentId } });
    if (parent && parent.authorId !== session.userId) await notify(parent.authorId, "POST_REPLY", "New reply", text.slice(0,120), "/feed");
  }

  return NextResponse.json({ comment });
}
