import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

function parseJwt(token: string) {
  try {
    const base64 = token.split(".")[1];
    const payload = atob(base64);
    return JSON.parse(payload);
  } catch {
    return null;
  }
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("access_token")?.value;

  // 🚫 Jangan proteksi login
  if (pathname.startsWith("/login")) {
    return NextResponse.next();
  }

  // 🚫 Belum login → ke login
  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const decoded = parseJwt(token);

  if (!decoded) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const role = decoded.role?.toLowerCase();

  // 🔒 Cashier tidak boleh ke admin
  if (pathname.startsWith("/admin") && role === "kasir") {
    return NextResponse.redirect(new URL("/kasir/pos", request.url));
  }

  // 🔒 Admin tidak boleh ke kasir
  if (pathname.startsWith("/kasir") && role === "admin") {
    return NextResponse.redirect(new URL("/admin/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/kasir/:path*", "/login"],
};