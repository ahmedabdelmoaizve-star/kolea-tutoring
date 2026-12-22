import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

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
        material: { select: { id: true, title: true, isFree: true, price: true } },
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
      sender: { select: { id: true, firstName: true, lastName: true } },
      receiver: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  const byPartner = new Map<string, any>();
  for (const m of all) {
    const partnerId = m.senderId === me ? m.receiverId : m.senderId;
    if (byPartner.has(partnerId)) continue;
    const p = m.senderId === me ? m.receiver : m.sender;
    byPartner.set(partnerId, {
      partnerId,
      partner: p,
      lastMessage: m.body,
      lastAt: m.createdAt,
      material: m.material,
      unread: m.receiverId === me && !m.readAt,
    });
  }

  return NextResponse.json({ conversations: [...byPartner.values()] });
}

export async function POST(req: NextRequest) {
  const me = await studentId();
  if (!me) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const receiverId = String(body.receiverId || "");
  const text = String(body.body || "").trim().slice(0, 2000);
  const materialId = body.materialId ? String(body.materialId) : null;
  if (!receiverId || !text || receiverId === me) return NextResponse.json({ error: "INVALID_MESSAGE" }, { status: 400 });
  const receiver = await prisma.studentProfile.findUnique({ where: { id: receiverId }, select: { id: true } });
  if (!receiver) return NextResponse.json({ error: "NO_RECIPIENT" }, { status: 404 });

  const message = await prisma.message.create({
    data: { senderId: me, receiverId, body: text, materialId },
    include: { material: { select: { id: true, title: true, isFree: true, price: true } } },
  });
  return NextResponse.json({ message }, { status: 201 });
}
