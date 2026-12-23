import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const secret = new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret");
const COOKIE = "kolea_session";

async function getRole(req: NextRequest) {
  const token = req.cookies.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as { role?: string; status?: string };
  } catch {
    return null;
  }
}

function safeNextPath(value: string | null) {
  if (!value) return null;
  if (!value.startsWith("/")) return null;
  if (value.startsWith("//")) return null;
  if (value.includes("\\")) return null;
  return value;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await getRole(req);

  if (pathname.startsWith("/dashboard")) {
    if (!session) {
      const url = req.nextUrl.clone();
      url.pathname = "/";
      url.searchParams.set("auth", "1");
      const next = safeNextPath(pathname + (req.nextUrl.search || ""));
      if (next) url.searchParams.set("next", next);
      return NextResponse.redirect(url);
    }
    if (pathname.startsWith("/dashboard/admin") && session.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    if (pathname.startsWith("/dashboard/teacher") && session.role !== "TEACHER") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    if (pathname.startsWith("/dashboard/student") && session.role !== "STUDENT") {
      return NextResponse.redirect(new URL("/", req.url));
    }
  }

  // Pass It is an exclusive authenticated-student area.
  if (pathname === "/pass-it" || pathname.startsWith("/pass-it/")) {
    if (!session) {
      const url = new URL("/", req.url);
      url.searchParams.set("auth", "1");
      const next = safeNextPath(pathname + (req.nextUrl.search || ""));
      if (next) url.searchParams.set("next", next);
      return NextResponse.redirect(url);
    }
    if (session.role !== "STUDENT") {
      return NextResponse.redirect(new URL("/", req.url));
    }
  }

  // Build It studio requires login.
  if (pathname === "/buildit/studio" || pathname.startsWith("/buildit/studio/")) {
    if (!session) {
      const url = new URL("/", req.url);
      url.searchParams.set("auth", "1");
      const next = safeNextPath(pathname + (req.nextUrl.search || ""));
      if (next) url.searchParams.set("next", next);
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/pass-it", "/pass-it/:path*", "/buildit/studio/:path*", "/buildit/studio"],
};

