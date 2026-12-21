import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ folder: string; name: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { folder, name } = await params;
  if (folder !== "transcripts") return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  if (!/^[A-Za-z0-9._-]+$/.test(name)) return NextResponse.json({ error: "INVALID" }, { status: 400 });

  // Only admins, or the teacher who owns the transcript, may open it.
  if (session.role !== "ADMIN" && session.role !== "TEACHER") {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  if (session.role === "TEACHER") {
    const profile = await prisma.teacherProfile.findUnique({ where: { userId: session.userId } });
    const owned = profile && await prisma.transcript.findFirst({ where: { teacherId: profile.id, fileUrl: `/api/files/transcripts/${name}` } });
    if (!owned) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const file = path.join(process.cwd(), "storage", folder, name);
  try {
    const bytes = await readFile(file);
    const ext = path.extname(name).toLowerCase();
    const type = ext === ".pdf" ? "application/pdf" : ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : ext === ".gif" ? "image/gif" : "image/jpeg";
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": type,
        "Content-Disposition": `inline; filename="${name}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
}
