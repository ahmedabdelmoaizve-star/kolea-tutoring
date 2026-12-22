import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, createSession, roleHome } from "@/lib/auth";

function safeNextPath(value: unknown) {
  if (typeof value !== "string") return null;
  if (!value.startsWith("/")) return null;
  if (value.startsWith("//")) return null;
  if (value.includes("\\")) return null;
  return value;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = body?.email;
    const password = body?.password;
    const next = safeNextPath(body?.next);
    if (!email || !password) return NextResponse.json({ error: "MISSING" }, { status: 400 });
    const user = await prisma.user.findUnique({ where: { email: String(email).toLowerCase().trim() } });
    if (!user) return NextResponse.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });
    const ok = await verifyPassword(String(password), user.passwordHash);
    if (!ok) return NextResponse.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });

    if (user.role === "TEACHER" && user.status === "PENDING") {
      return NextResponse.json({ error: "PENDING" }, { status: 403 });
    }
    if (user.status === "REJECTED" || user.status === "SUSPENDED") {
      return NextResponse.json({ error: user.status }, { status: 403 });
    }

    await createSession({ userId: user.id, role: user.role as any, status: user.status, email: user.email });
    const fallback = roleHome(user.role);
    const redirect = next && (user.role === "STUDENT" ? next.startsWith("/pass-it") || next.startsWith("/dashboard/student") : next.startsWith(fallback))
      ? next
      : fallback;
    return NextResponse.json({ ok: true, role: user.role, redirect });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}

