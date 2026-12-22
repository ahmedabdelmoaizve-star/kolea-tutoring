import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "STUDENT") {
    return NextResponse.json({ unreadMessages: 0, pendingRequests: 0 });
  }
  const me = await prisma.studentProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
  if (!me) return NextResponse.json({ unreadMessages: 0, pendingRequests: 0 });

  const [unreadMessages, pendingRequests] = await Promise.all([
    prisma.message.count({ where: { receiverId: me.id, readAt: null } }),
    prisma.materialRequest.count({ where: { material: { ownerId: me.id }, status: "PENDING" } }),
  ]);

  return NextResponse.json({ unreadMessages, pendingRequests });
}
