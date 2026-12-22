import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { MAX_FILES, MAX_FILE_BYTES, materialInclude } from "@/lib/passit";

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
]);

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const view = sp.get("view") || "all";
  const mine = sp.get("mine") === "true";
  const session = await getSession();

  if (!session || session.role !== "STUDENT") {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const where: any = {};
  if (mine) {
    const me = await prisma.studentProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
    if (!me) return NextResponse.json({ error: "NO_PROFILE" }, { status: 400 });
    where.ownerId = me.id;
    where.status = { not: "REMOVED" };
  } else {
    where.status = "ACTIVE";
    if (view === "buy") where.isFree = false;
    if (view === "give") where.isFree = true;
  }

  const subject = sp.get("subject");
  const level = sp.get("level");
  const type = sp.get("type");
  const priceType = sp.get("priceType");
  const maxPriceRaw = sp.get("maxPrice");
  const q = (sp.get("q") || "").trim();

  if (subject) where.subjectId = subject;
  if (level) where.academicLevel = level;
  if (type) where.materialType = type;
  if (priceType && ["FIXED", "NEGOTIABLE", "FREE"].includes(priceType)) {
    where.priceType = priceType;
  }
  if (maxPriceRaw && maxPriceRaw.trim() !== "") {
    const maxPrice = Number.parseInt(maxPriceRaw, 10);
    if (Number.isFinite(maxPrice) && maxPrice >= 0) {
      where.AND = [
        ...(where.AND || []),
        { OR: [{ isFree: true }, { priceType: "NEGOTIABLE" }, { price: { lte: maxPrice } }] },
      ];
    }
  }
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { materialType: { contains: q, mode: "insensitive" } },
      { subject: { nameFr: { contains: q, mode: "insensitive" } } },
      { subject: { nameAr: { contains: q, mode: "insensitive" } } },
      { owner: { firstName: { contains: q, mode: "insensitive" } } },
      { owner: { lastName: { contains: q, mode: "insensitive" } } },
    ];
  }

  const materials = await prisma.material.findMany({
    where,
    include: materialInclude(),
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ materials });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== "STUDENT") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    const owner = await prisma.studentProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
    if (!owner) return NextResponse.json({ error: "NO_PROFILE" }, { status: 400 });

    const fd = await req.formData();
    const title = String(fd.get("title") || "").trim();
    const subjectId = String(fd.get("subjectId") || "").trim();
    const academicLevel = String(fd.get("academicLevel") || "").trim();
    const materialType = String(fd.get("materialType") || "").trim();
    const description = String(fd.get("description") || "").trim();
    const isFree = String(fd.get("isFree") || "") === "true";
    const priceTypeRaw = String(fd.get("priceType") || (isFree ? "FREE" : "FIXED")).toUpperCase();
    const priceType = isFree ? "FREE" : priceTypeRaw === "NEGOTIABLE" ? "NEGOTIABLE" : "FIXED";
    const deliveryMethod = String(fd.get("deliveryMethod") || "").trim();
    const contactInfo = String(fd.get("contactInfo") || "").trim();
    const priceRaw = String(fd.get("price") || "").trim();

    if (!title || !subjectId || !academicLevel || !materialType || !description) {
      return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
    }
    const subject = await prisma.subject.findUnique({ where: { id: subjectId }, select: { id: true } });
    if (!subject) return NextResponse.json({ error: "INVALID_SUBJECT" }, { status: 400 });

    let price: number | null = null;
    if (!isFree && priceType === "FIXED") {
      price = Number.parseInt(priceRaw, 10);
      if (!Number.isFinite(price) || price < 0) return NextResponse.json({ error: "INVALID_PRICE" }, { status: 400 });
    } else if (!isFree && priceType === "NEGOTIABLE" && priceRaw) {
      const parsed = Number.parseInt(priceRaw, 10);
      if (Number.isFinite(parsed) && parsed >= 0) price = parsed;
    }

    const files = fd.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
    if (files.length > MAX_FILES) return NextResponse.json({ error: "TOO_MANY_FILES" }, { status: 400 });

    const fileData: { url: string; fileName: string; mimeType: string }[] = [];
    for (const file of files) {
      if (!ALLOWED_MIME.has(file.type)) return NextResponse.json({ error: "INVALID_FILE" }, { status: 400 });
      if (file.size > MAX_FILE_BYTES) return NextResponse.json({ error: "FILE_TOO_LARGE" }, { status: 400 });
      const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
      fileData.push({ url: `data:${file.type};base64,${base64}`, fileName: file.name || "file", mimeType: file.type });
    }

    const material = await prisma.material.create({
      data: {
        ownerId: owner.id,
        title,
        subjectId,
        academicLevel,
        materialType,
        description,
        price: isFree ? null : price,
        priceType,
        isFree,
        deliveryMethod: deliveryMethod || null,
        contactInfo: contactInfo || null,
        files: { create: fileData },
      },
      include: materialInclude(),
    });

    return NextResponse.json({ material }, { status: 201 });
  } catch (e) {
    console.error("POST /api/passit/materials", e);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
