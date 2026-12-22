import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { MAX_FILE_BYTES } from "@/lib/passit";

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
]);

async function studentId() {
  const session = await getSession();
  if (!session || session.role !== "STUDENT") return null;
  const me = await prisma.studentProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
  return me?.id || null;
}

export async function GET(req: NextRequest) {
  const me = await studentId();
  if (!me) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const partner = req.nextUrl.searchParams.get("with");
  if (partner) {
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: me, receiverId: partner },
          { senderId: partner, receiverId: me },
        ],
      },
      include: {
        material: { select: { id: true, title: true, isFree: true, price: true, priceType: true } },
        wantRequest: { select: { id: true, title: true, budget: true } },
      },
      orderBy: { createdAt: "asc" },
    });
    const other = await prisma.studentProfile.findUnique({
      where: { id: partner },
      select: { id: true, firstName: true, lastName: true, institution: true, photoUrl: true },
    });
    await prisma.message.updateMany({
      where: { senderId: partner, receiverId: me, readAt: null },
      data: { readAt: new Date() },
    });
    return NextResponse.json({ messages, partner: other });
  }

  const all = await prisma.message.findMany({
    where: { OR: [{ senderId: me }, { receiverId: me }] },
    orderBy: { createdAt: "desc" },
    include: {
      material: { select: { id: true, title: true, isFree: true } },
      wantRequest: { select: { id: true, title: true } },
      sender: { select: { id: true, firstName: true, lastName: true } },
      receiver: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  const byPartner = new Map<string, any>();
  let unreadCount = 0;
  for (const m of all) {
    const isUnread = m.receiverId === me && !m.readAt;
    if (isUnread) unreadCount++;
    const partnerId = m.senderId === me ? m.receiverId : m.senderId;
    if (byPartner.has(partnerId)) {
      if (isUnread) byPartner.get(partnerId).unread = true;
      continue;
    }
    const p = m.senderId === me ? m.receiver : m.sender;
    byPartner.set(partnerId, {
      partnerId,
      partner: p,
      lastMessage: m.body || (m.attachmentName ? `📎 ${m.attachmentName}` : ""),
      lastAt: m.createdAt,
      material: m.material,
      wantRequest: m.wantRequest,
      unread: isUnread,
    });
  }

  return NextResponse.json({ conversations: [...byPartner.values()], unreadCount });
}

export async function POST(req: NextRequest) {
  const me = await studentId();
  if (!me) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const contentType = req.headers.get("content-type") || "";
  let receiverId = "";
  let text = "";
  let materialId: string | null = null;
  let wantRequestId: string | null = null;
  let attachmentUrl: string | null = null;
  let attachmentName: string | null = null;
  let attachmentMime: string | null = null;

  if (contentType.includes("multipart/form-data")) {
    const fd = await req.formData();
    receiverId = String(fd.get("receiverId") || "");
    text = String(fd.get("body") || "").trim().slice(0, 2000);
    materialId = fd.get("materialId") ? String(fd.get("materialId")) : null;
    wantRequestId = fd.get("wantRequestId") ? String(fd.get("wantRequestId")) : null;
    const file = fd.get("attachment");
    if (file instanceof File && file.size > 0) {
      if (!ALLOWED_MIME.has(file.type)) return NextResponse.json({ error: "INVALID_FILE" }, { status: 400 });
      if (file.size > MAX_FILE_BYTES) return NextResponse.json({ error: "FILE_TOO_LARGE" }, { status: 400 });
      const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
      attachmentUrl = `data:${file.type};base64,${base64}`;
      attachmentName = file.name || "attachment";
      attachmentMime = file.type;
    }
  } else {
    const body = await req.json().catch(() => ({}));
    receiverId = String(body.receiverId || "");
    text = String(body.body || "").trim().slice(0, 2000);
    materialId = body.materialId ? String(body.materialId) : null;
    wantRequestId = body.wantRequestId ? String(body.wantRequestId) : null;
  }

  if (!receiverId || (!text && !attachmentUrl) || receiverId === me) {
    return NextResponse.json({ error: "INVALID_MESSAGE" }, { status: 400 });
  }
  const receiver = await prisma.studentProfile.findUnique({ where: { id: receiverId }, select: { id: true } });
  if (!receiver) return NextResponse.json({ error: "NO_RECIPIENT" }, { status: 404 });

  const message = await prisma.message.create({
    data: {
      senderId: me,
      receiverId,
      body: text || (attachmentName ? `Shared file: ${attachmentName}` : ""),
      materialId,
      wantRequestId,
      attachmentUrl,
      attachmentName,
      attachmentMime,
    },
    include: {
      material: { select: { id: true, title: true, isFree: true, price: true, priceType: true } },
      wantRequest: { select: { id: true, title: true, budget: true } },
    },
  });
  return NextResponse.json({ message }, { status: 201 });
}
