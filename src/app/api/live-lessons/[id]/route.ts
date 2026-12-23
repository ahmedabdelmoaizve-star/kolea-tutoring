import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

async function notify(userId: string, type: string, title: string, body?: string, href?: string) {
  try { await prisma.notification.create({ data: { userId, type, title, body: body || null, href: href || null } }); } catch {}
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await params;
  const lesson = await prisma.liveLesson.findUnique({ where: { id }, include: { subject: true, teacher: { select: { id:true, firstName:true,lastName:true,photoUrl:true, userId:true } }, _count: { select: { bookings: true } } } });
  if (!lesson) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  let myBooking: any = null;
  let canSeeMeet = false;
  let isOwner = false;

  if (session.role === "TEACHER") {
    const t = await prisma.teacherProfile.findUnique({ where: { userId: session.userId } });
    isOwner = !!t && t.id === lesson.teacherId;
  }
  if (session.role === "STUDENT") {
    const st = await prisma.studentProfile.findUnique({ where: { userId: session.userId } });
    if (st) {
      myBooking = await prisma.liveLessonBooking.findUnique({ where: { lessonId_studentId: { lessonId: id, studentId: st.id } } });
      canSeeMeet = !!myBooking && myBooking.status === "APPROVED" && myBooking.paymentStatus === "CONFIRMED";
    }
  }
  if (session.role === "ADMIN") canSeeMeet = true;
  if (isOwner) canSeeMeet = true;

  return NextResponse.json({
    lesson: { ...lesson, meetLink: canSeeMeet ? lesson.meetLink : null, hasMeetLink: !!lesson.meetLink },
    myBooking,
    isOwner,
  });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "TEACHER") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const teacher = await prisma.teacherProfile.findUnique({ where: { userId: session.userId } });
  if (!teacher) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const { id } = await params;
  const lesson = await prisma.liveLesson.findUnique({ where: { id }, include: { bookings: { include: { student: { include: { user: true } } } } } });
  if (!lesson || lesson.teacherId !== teacher.id) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const body = await req.json();
  const data: any = {};
  if (typeof body.title === "string") data.title = body.title.trim().slice(0,160);
  if (typeof body.description === "string") data.description = body.description.trim().slice(0,4000);
  if (typeof body.moduleName === "string") data.moduleName = body.moduleName.trim().slice(0,160) || null;
  if (typeof body.academicLevel === "string") data.academicLevel = body.academicLevel.trim().slice(0,120) || null;
  if (body.subjectId !== undefined) data.subjectId = body.subjectId || null;
  if (body.scheduledAt) { const d = new Date(body.scheduledAt); if (!isNaN(d.getTime())) data.scheduledAt = d; }
  if (body.bookingDeadline !== undefined) { if (!body.bookingDeadline) data.bookingDeadline = null; else { const d=new Date(body.bookingDeadline); if(!isNaN(d.getTime())) data.bookingDeadline=d; } }
  if (body.durationMinutes !== undefined) data.durationMinutes = Math.max(15, Math.min(480, Math.round(Number(body.durationMinutes)||60)));
  if (body.priceDa !== undefined) data.priceDa = Math.max(0, Math.round(Number(body.priceDa)||0));
  if (body.maxSeats !== undefined) data.maxSeats = body.maxSeats ? Math.max(1, Math.round(Number(body.maxSeats))) : null;
  if (typeof body.meetLink === "string") data.meetLink = body.meetLink.trim() || null;
  if (typeof body.status === "string" && ["DRAFT","PUBLISHED","CANCELLED","COMPLETED"].includes(body.status)) data.status = body.status;

  const updated = await prisma.liveLesson.update({ where: { id }, data, include: { subject: true } });

  if (body.status === "CANCELLED" && lesson.status !== "CANCELLED") {
    for (const b of lesson.bookings) await notify(b.student.userId, "LIVE_LESSON_CANCELLED", "Live lesson cancelled", `"${lesson.title}" was cancelled.`, "/dashboard/student");
  }
  if (data.scheduledAt && lesson.scheduledAt.getTime() !== new Date(data.scheduledAt).getTime()) {
    // handled by compare above
  }
  if (typeof body.meetLink === "string" && body.meetLink.trim() && body.meetLink.trim() !== (lesson.meetLink||"")) {
    for (const b of lesson.bookings.filter(x=>x.status==="APPROVED" && x.paymentStatus==="CONFIRMED")) {
      await notify(b.student.userId, "LIVE_LESSON_MEET_READY", "Meet link available", `"${lesson.title}" is ready to join.`, "/dashboard/student");
    }
  }

  return NextResponse.json({ lesson: updated });
}
