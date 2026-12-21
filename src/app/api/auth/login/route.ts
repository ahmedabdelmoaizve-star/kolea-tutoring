import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, createSession, roleHome } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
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
    return NextResponse.json({ ok: true, role: user.role, redirect: roleHome(user.role) });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
