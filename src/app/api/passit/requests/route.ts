import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

async function studentId() {
  const session = await getSession();
  if (!session || session.role !== "STUDENT") return null;
  const me = await prisma.studentProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
  return me?.id || null;
}

export async function GET() {
  const me = await studentId();
  if (!me) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const [incoming, outgoing] = await Promise.all([
    prisma.materialRequest.findMany({
      where: { material: { ownerId: me } },
      include: {
        material: { select: { id: true, title: true, isFree: true, price: true, status: true } },
        requester: { select: { id: true, firstName: true, lastName: true, institution: true, academicYear: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.materialRequest.findMany({
      where: { requesterId: me },
      include: {
        material: {
          select: {
            id: true,
            title: true,
            isFree: true,
            price: true,
            status: true,
            owner: { select: { id: true, firstName: true, lastName: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return NextResponse.json({ incoming, outgoing });
}

export async function POST(req: NextRequest) {
  const me = await studentId();
  if (!me) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const materialId = String(body.materialId || "");
  const message = String(body.message || "").trim().slice(0, 1000);

  const material = await prisma.material.findUnique({ where: { id: materialId } });
  if (!material || material.status !== "ACTIVE") return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  if (material.ownerId === me) return NextResponse.json({ error: "OWN_MATERIAL" }, { status: 400 });

  const request = await prisma.materialRequest.upsert({
    where: { materialId_requesterId: { materialId, requesterId: me } },
    update: { status: "PENDING", message: message || undefined },
    create: { materialId, requesterId: me, message: message || null },
  });

  // Open an internal conversation with the owner (or donor for Give It)
  const existing = await prisma.message.findFirst({
    where: { senderId: me, receiverId: material.ownerId, materialId },
  });
  if (!existing) {
    await prisma.message.create({
      data: {
        senderId: me,
        receiverId: material.ownerId,
        materialId,
        body: message || `Hello, I'm interested in "${material.title}".`,
      },
    });
  }

  return NextResponse.json({ request }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const me = await studentId();
  if (!me) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "");
  const status = String(body.status || "");
  if (!["ACCEPTED", "DECLINED", "PENDING"].includes(status)) {
    return NextResponse.json({ error: "INVALID_STATUS" }, { status: 400 });
  }
  const request = await prisma.materialRequest.findUnique({ where: { id }, include: { material: true } });
  if (!request || request.material.ownerId !== me) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const updated = await prisma.materialRequest.update({ where: { id }, data: { status } });
  return NextResponse.json({ request: updated });
}
