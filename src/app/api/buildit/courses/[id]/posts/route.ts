import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

async function canAccess(courseId:string, session:any){
  if(!session) return {ok:false};
  const creator = await prisma.creatorProfile.findUnique({ where: { userId: session.userId } });
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if(!course) return {ok:false};
  if(creator && creator.id === course.creatorId) return {ok:true, isOwner:true, course};
  const student = await prisma.studentProfile.findUnique({ where: { userId: session.userId } });
  if(!student) return {ok:false};
  const enr = await prisma.enrollment.findUnique({ where: { courseId_studentId: { courseId, studentId: student.id } } });
  return {ok: !!enr && enr.status==="ACTIVE", student, course};
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  const access = await canAccess(id, session);
  if(!access.ok) return NextResponse.json({ error:"FORBIDDEN" }, { status: 403 });
  const posts = await prisma.coursePost.findMany({
    where: { courseId: id },
    include: { author: { select: { id:true, email:true, role:true, studentProfile:{select:{firstName:true,lastName:true}}, teacherProfile:{select:{firstName:true,lastName:true}}, creatorProfile:{select:{displayName:true}} } }, comments: { include: { author: { select: { id:true, role:true, studentProfile:{select:{firstName:true,lastName:true}}, teacherProfile:{select:{firstName:true,lastName:true}}, creatorProfile:{select:{displayName:true}} } } }, orderBy:{createdAt:"asc"} } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return NextResponse.json({ posts });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  const access = await canAccess(id, session);
  if(!access.ok || !session) return NextResponse.json({ error:"FORBIDDEN" }, { status: 403 });
  const body = await req.json();
  if(body.type === "comment"){
    const postId = String(body.postId||"");
    const post = await prisma.coursePost.findUnique({ where:{id:postId} });
    if(!post || post.courseId !== id) return NextResponse.json({error:"NOT_FOUND"},{status:404});
    const comment = await prisma.courseComment.create({ data: { postId, authorId: session.userId, body: String(body.body||"").trim().slice(0,2000) } });
    return NextResponse.json({ comment });
  }
  const postBody = String(body.body||"").trim().slice(0,5000);
  if(!postBody) return NextResponse.json({error:"MISSING_FIELDS"},{status:400});
  const post = await prisma.coursePost.create({ data: { courseId:id, authorId: session.userId, title: String(body.title||"").trim().slice(0,140) || null, body: postBody } });
  return NextResponse.json({ post });
}
