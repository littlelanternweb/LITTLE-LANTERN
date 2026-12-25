import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/admin/login") {
    return NextResponse.next();
  }

  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
  });

  const isApi = pathname.startsWith("/api/");

  if (!token) {
    if (isApi) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL("/admin/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const role = (token as any).role as string | undefined;

  // Faculty accounts may only access /faculty/* and /api/faculty/*
  if (role === "FACULTY" && (pathname.startsWith("/admin") || pathname.startsWith("/api/admin"))) {
    if (isApi) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.redirect(new URL("/faculty/dashboard", req.url));
  }

  // Strictly block non-SUPER_ADMIN from Accounting UI & API
  if (
    (pathname.startsWith("/admin/accounting") || pathname.startsWith("/api/admin/accounting")) &&
    role !== "SUPER_ADMIN"
  ) {
    if (isApi) {
      return NextResponse.json({ error: "Forbidden: Super Admin access only" }, { status: 403 });
    }
    return NextResponse.redirect(new URL("/admin", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/faculty/:path*",
    "/api/admin/:path*",
    "/api/faculty/:path*",
  ],
};
