import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const category = (searchParams.get("category") || "").trim();
  const level = (searchParams.get("level") || "").trim();
  const mine = searchParams.get("mine") === "true";

  if (mine) {
    if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    const creator = await prisma.creatorProfile.findUnique({ where: { userId: session.userId } });
    if (!creator) return NextResponse.json({ courses: [] });
    const courses = await prisma.course.findMany({ where: { creatorId: creator.id }, include: { _count: { select: { enrollments: true, reviews: true, modules: true } }, modules: { include: { lessons: true } } }, orderBy: { createdAt: "desc" } });
    return NextResponse.json({ courses });
  }

  const where: any = { status: "PUBLISHED", creator: { status: "ACTIVE" } };
  if (q) where.OR = [{ title: { contains: q } }, { description: { contains: q } }, { category: { contains: q } }];
  if (category) where.category = category;
  if (level) where.level = level;

  const courses = await prisma.course.findMany({
    where,
    include: {
      creator: { select: { displayName: true, photoUrl: true } },
      _count: { select: { enrollments: true, reviews: true } },
      reviews: { select: { rating: true } },
      modules: { include: { _count: { select: { lessons: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const mapped = courses.map((c:any)=> {
    const ratings = c.reviews || [];
    const avg = ratings.length ? ratings.reduce((a:number,r:any)=>a+r.rating,0)/ratings.length : 0;
    const { reviews, ...rest } = c;
    return { ...rest, ratingAvg: Math.round(avg*10)/10, ratingCount: ratings.length };
  });
  return NextResponse.json({ courses: mapped });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const creator = await prisma.creatorProfile.findUnique({ where: { userId: session.userId } });
  if (!creator) return NextResponse.json({ error: "NOT_CREATOR" }, { status: 403 });

  const body = await req.json();
  const title = String(body.title || "").trim().slice(0, 140);
  const description = String(body.description || "").trim().slice(0, 5000);
  const category = String(body.category || "").trim().slice(0, 80) || "General";
  if (!title || !description) return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });

  const priceDa = Math.max(0, Math.round(Number(body.priceDa || 0) || 0));
  const isFree = !!body.isFree || priceDa === 0;
  const level = ["BEGINNER","INTERMEDIATE","ADVANCED"].includes(body.level) ? body.level : "BEGINNER";

  const course = await prisma.course.create({
    data: {
      creatorId: creator.id,
      title, description, category, level,
      language: String(body.language || "fr").slice(0,5),
      thumbnailUrl: String(body.thumbnailUrl || "").trim() || null,
      coverUrl: String(body.coverUrl || "").trim() || null,
      priceDa: isFree ? 0 : priceDa,
      isFree,
      status: "DRAFT",
      learningGoals: String(body.learningGoals || "").trim().slice(0, 3000) || null,
      targetAudience: String(body.targetAudience || "").trim().slice(0, 2000) || null,
      requirements: String(body.requirements || "").trim().slice(0, 2000) || null,
    },
  });
  return NextResponse.json({ course });
}
