import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { extractIp } from "@/lib/ip";

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

export async function middleware(req: NextRequest) {
  const ip = extractIp(req);

  // Skip ban check for API auth routes and static assets
  const pathname = req.nextUrl.pathname;
  if (
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/signup") ||
    pathname === "/banned"
  ) {
    return NextResponse.next();
  }

  // Check IP ban via internal API
  try {
    const baseUrl = req.nextUrl.origin;
    const checkRes = await fetch(`${baseUrl}/api/check-ban?ip=${encodeURIComponent(ip)}`, {
      headers: { "x-internal": "1" },
    });
    if (checkRes.ok) {
      const data = await checkRes.json();
      if (data.banned) {
        if (pathname.startsWith("/api/")) {
          return NextResponse.json(
            { error: "IP가 차단되었습니다.", reason: data.reason },
            { status: 403 }
          );
        }
        return NextResponse.redirect(new URL("/banned", req.url));
      }
    }
  } catch {
    // IP check failure should not block users
  }

  // Check user ban
  const session = await auth();
  if (session?.user?.isBanned) {
    const banUntil = session.user.banUntil ? new Date(session.user.banUntil) : null;
    if (!banUntil || banUntil > new Date()) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "계정이 차단되었습니다." }, { status: 403 });
      }
      return NextResponse.redirect(new URL("/banned", req.url));
    }
  }

  return NextResponse.next();
}
