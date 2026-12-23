import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCommissionSettings } from "@/lib/settings";

const IMAGE_MIME = new Set(["image/jpeg","image/png","image/webp"]);
const VIDEO_MIME = new Set(["video/mp4","video/webm"]);
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_VIDEO_BYTES = 8 * 1024 * 1024;
const MAX_FILES = 6;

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
      media: { orderBy: { createdAt: "asc" } },
    },
    orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
    take: 100,
  });
  return NextResponse.json({ posts });
}

function asString(v: FormDataEntryValue | null) { return typeof v === "string" ? v : ""; }

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "TEACHER") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const teacher = await prisma.teacherProfile.findUnique({ where: { userId: session.userId }, include:{ user:true } });
  if (!teacher || teacher.user.status !== "APPROVED") return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const contentType = req.headers.get("content-type") || "";
  let body: any = {};
  let files: File[] = [];
  if (contentType.includes("multipart/form-data")) {
    const fd = await req.formData();
    body = {
      type: asString(fd.get("type")),
      title: asString(fd.get("title")),
      content: asString(fd.get("content")),
      isPinned: asString(fd.get("isPinned")) === "true",
      createLesson: asString(fd.get("createLesson")) === "true",
      lesson: fd.get("lesson") ? JSON.parse(asString(fd.get("lesson"))) : null,
    };
    files = fd.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  } else {
    body = await req.json();
    files = [];
  }

  const type = ["POST","QUESTION","ANNOUNCEMENT","LESSON"].includes(body.type) ? body.type : "POST";
  const title = String(body.title || "").trim().slice(0,160) || null;
  const content = String(body.content || "").trim().slice(0,5000);
  if (!content && files.length === 0) return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
  if (files.length > MAX_FILES) return NextResponse.json({ error: "TOO_MANY_FILES" }, { status: 400 });

  const mediaData: { url:string; mimeType:string; kind:string; fileName:string; size:number }[] = [];
  for (const file of files) {
    const mime = file.type;
    const isImage = IMAGE_MIME.has(mime);
    const isVideo = VIDEO_MIME.has(mime);
    if (!isImage && !isVideo) return NextResponse.json({ error: "INVALID_FILE_TYPE" }, { status: 400 });
    if (isImage && file.size > MAX_IMAGE_BYTES) return NextResponse.json({ error: "IMAGE_TOO_LARGE" }, { status: 400 });
    if (isVideo && file.size > MAX_VIDEO_BYTES) return NextResponse.json({ error: "VIDEO_TOO_LARGE" }, { status: 400 });
    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    mediaData.push({ url: `data:${mime};base64,${base64}`, mimeType: mime, kind: isVideo ? "VIDEO" : "IMAGE", fileName: file.name || "file", size: file.size });
  }

  let liveLessonId: string | null = null;
  if ((type === "LESSON" || body.createLesson) && body.lesson) {
    const l = body.lesson;
    const scheduledAt = new Date(l.scheduledAt);
    if (!l.title || !l.description || isNaN(scheduledAt.getTime())) return NextResponse.json({ error: "INVALID_LESSON" }, { status: 400 });
    const priceDa = Math.max(0, Math.round(Number(l.priceDa||0)));
    await getCommissionSettings(); // ensure settings exist/readable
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
        status: l.publishLesson === false ? "DRAFT" : "PUBLISHED",
      }
    });
    liveLessonId = lesson.id;
  }

  const post = await prisma.teacherPost.create({
    data: {
      teacherId: teacher.id,
      type: liveLessonId ? "LESSON" : type,
      title,
      content: content || (mediaData.length ? "" : ""),
      imageUrl: mediaData.find(m=>m.kind==="IMAGE")?.url || null,
      isPinned: !!body.isPinned,
      liveLessonId,
      media: { create: mediaData },
    },
    include: { liveLesson: { include: { subject:true, _count:{select:{bookings:true}} } }, teacher: { select: { id:true, firstName:true,lastName:true,photoUrl:true } }, media: true },
  });

  return NextResponse.json({ post });
}
