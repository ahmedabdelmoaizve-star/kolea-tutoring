import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await params;
  const { status } = await req.json();
  if (!["CONFIRMED", "CANCELLED"].includes(status)) return NextResponse.json({ error: "INVALID_STATUS" }, { status: 400 });

  const booking = await prisma.booking.findUnique({ where: { id }, include: { teacher: true, student: true } });
  if (!booking) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  if (session.role === "TEACHER") {
    const profile = await prisma.teacherProfile.findUnique({ where: { userId: session.userId } });
    if (!profile || profile.id !== booking.teacherId) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  } else if (session.role === "STUDENT") {
    const profile = await prisma.studentProfile.findUnique({ where: { userId: session.userId } });
    // students can only cancel their own
    if (!profile || profile.id !== booking.studentId || status !== "CANCELLED") return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  } else if (session.role !== "ADMIN") {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const updated = await prisma.booking.update({ where: { id }, data: { status } });
  return NextResponse.json({ booking: updated });
}
