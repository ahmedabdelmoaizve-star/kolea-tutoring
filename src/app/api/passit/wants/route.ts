import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const mine = sp.get("mine") === "true";
  const subject = sp.get("subject");
  const level = sp.get("level");
  const type = sp.get("type");
  const q = (sp.get("q") || "").trim();

  const session = await getSession();
  if (!session || session.role !== "STUDENT") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const where: any = {};
  if (mine) {
    const me = await prisma.studentProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
    if (!me) return NextResponse.json({ error: "NO_PROFILE" }, { status: 400 });
    where.requesterId = me.id;
    where.status = { not: "REMOVED" };
  } else {
    where.status = "ACTIVE";
  }

  if (subject) where.subjectId = subject;
  if (level) where.academicLevel = level;
  if (type) where.materialType = type;
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { chapter: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { subject: { nameFr: { contains: q, mode: "insensitive" } } },
      { subject: { nameAr: { contains: q, mode: "insensitive" } } },
    ];
  }

  const wants = await prisma.wantRequest.findMany({
    where,
    include: {
      requester: { select: { id: true, firstName: true, lastName: true, institution: true, academicYear: true } },
      subject: { select: { id: true, slug: true, nameFr: true, nameAr: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ wants });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== "STUDENT") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    const me = await prisma.studentProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
    if (!me) return NextResponse.json({ error: "NO_PROFILE" }, { status: 400 });

    const body = await req.json().catch(() => ({}));
    const title = String(body.title || "").trim();
    const subjectId = String(body.subjectId || "").trim();
    const chapter = String(body.chapter || "").trim() || null;
    const academicLevel = String(body.academicLevel || "").trim();
    const materialType = String(body.materialType || "").trim();
    const description = String(body.description || "").trim();
    const contactPref = String(body.contactPref || "").trim() || null;
    const budgetRaw = body.budget !== undefined && body.budget !== null ? String(body.budget).trim() : "";

    if (!title || !subjectId || !academicLevel || !materialType || !description) {
      return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
    }
    const subject = await prisma.subject.findUnique({ where: { id: subjectId }, select: { id: true } });
    if (!subject) return NextResponse.json({ error: "INVALID_SUBJECT" }, { status: 400 });

    let budget: number | null = null;
    if (budgetRaw !== "") {
      const parsed = Number.parseInt(budgetRaw, 10);
      if (Number.isFinite(parsed) && parsed >= 0) budget = parsed;
    }

    const want = await prisma.wantRequest.create({
      data: {
        requesterId: me.id,
        title,
        subjectId,
        chapter,
        academicLevel,
        materialType,
        description,
        budget,
        contactPref,
      },
      include: {
        requester: { select: { id: true, firstName: true, lastName: true, institution: true, academicYear: true } },
        subject: { select: { id: true, slug: true, nameFr: true, nameAr: true } },
      },
    });

    return NextResponse.json({ want }, { status: 201 });
  } catch (e) {
    console.error("POST /api/passit/wants", e);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
