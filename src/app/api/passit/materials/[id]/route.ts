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

async function requireOwner(id: string) {
  const session = await getSession();
  if (!session || session.role !== "STUDENT") return null;
  const me = await prisma.studentProfile.findUnique({ where: { userId: session.userId }, select: { id: true } });
  if (!me) return null;
  const material = await prisma.material.findUnique({ where: { id }, include: { files: true } });
  if (!material || material.ownerId !== me.id) return null;
  return material;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "STUDENT") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await params;
  const material = await prisma.material.findUnique({ where: { id }, include: materialInclude() });
  if (!material || material.status === "REMOVED") return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  return NextResponse.json({ material });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const current = await requireOwner(id);
  if (!current) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const fd = await req.formData();
  const data: any = {};

  const title = String(fd.get("title") || "").trim();
  const description = String(fd.get("description") || "").trim();
  const subjectId = String(fd.get("subjectId") || "").trim();
  const academicLevel = String(fd.get("academicLevel") || "").trim();
  const materialType = String(fd.get("materialType") || "").trim();
  const deliveryMethod = String(fd.get("deliveryMethod") || "").trim();
  const contactInfo = String(fd.get("contactInfo") || "").trim();
  const status = String(fd.get("status") || "").trim();

  if (title) data.title = title;
  if (description) data.description = description;
  if (academicLevel) data.academicLevel = academicLevel;
  if (materialType) data.materialType = materialType;
  if (fd.has("deliveryMethod")) data.deliveryMethod = deliveryMethod || null;
  if (fd.has("contactInfo")) data.contactInfo = contactInfo || null;
  if (["ACTIVE", "PAUSED", "REMOVED"].includes(status)) data.status = status;
  if (subjectId) {
    const subject = await prisma.subject.findUnique({ where: { id: subjectId }, select: { id: true } });
    if (!subject) return NextResponse.json({ error: "INVALID_SUBJECT" }, { status: 400 });
    data.subjectId = subjectId;
  }

  // Pass It: Buy/Sell only (Give It removed).
  data.isFree = false;
  if (fd.has("priceType")) {
    const pt = String(fd.get("priceType") || "").toUpperCase();
    if (pt === "FIXED" || pt === "NEGOTIABLE") data.priceType = pt;
  }
  const nextType = data.priceType || (current.priceType === "FREE" ? "FIXED" : current.priceType) || "FIXED";
  if (fd.has("price")) {
    const priceRaw = String(fd.get("price") || "").trim();
    if (nextType === "FIXED") {
      const price = Number.parseInt(priceRaw, 10);
      if (!Number.isFinite(price) || price < 0) return NextResponse.json({ error: "INVALID_PRICE" }, { status: 400 });
      data.price = price;
    } else {
      if (priceRaw === "") {
        data.price = null;
      } else {
        const parsed = Number.parseInt(priceRaw, 10);
        if (Number.isFinite(parsed) && parsed >= 0) data.price = parsed;
      }
    }
  }
  if (!fd.has("price") && current.isFree) {
    // legacy free material edited after Give It removal: keep price null but mark as negotiable unless set
    data.priceType = data.priceType || "NEGOTIABLE";
  }

  const newFiles = fd.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (newFiles.length > 0) {
    if (current.files.length + newFiles.length > MAX_FILES) {
      return NextResponse.json({ error: "TOO_MANY_FILES" }, { status: 400 });
    }
    const fileData: { url: string; fileName: string; mimeType: string }[] = [];
    for (const file of newFiles) {
      if (!ALLOWED_MIME.has(file.type)) return NextResponse.json({ error: "INVALID_FILE" }, { status: 400 });
      if (file.size > MAX_FILE_BYTES) return NextResponse.json({ error: "FILE_TOO_LARGE" }, { status: 400 });
      const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
      fileData.push({ url: `data:${file.type};base64,${base64}`, fileName: file.name || "file", mimeType: file.type });
    }
    data.files = { create: fileData };
  }

  const material = await prisma.material.update({ where: { id }, data, include: materialInclude() });
  return NextResponse.json({ material });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const current = await requireOwner(id);
  if (!current) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  await prisma.material.update({ where: { id }, data: { status: "REMOVED" } });
  return NextResponse.json({ ok: true });
}
