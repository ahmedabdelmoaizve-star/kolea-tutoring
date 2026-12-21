import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const teacher = await prisma.teacherProfile.findUnique({
    where: { id },
    include: {
      user: { select: { status: true, role: true } },
      subjects: { include: { subject: true } },
      advertisements: { where: { isActive: true }, include: { subject: true }, orderBy: { createdAt: "desc" } },
      socialAccounts: true,
    },
  });
  if (!teacher || teacher.user.role !== "TEACHER" || teacher.user.status !== "APPROVED") {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  return NextResponse.json({ teacher });
}
