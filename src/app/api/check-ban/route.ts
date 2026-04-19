import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const internal = req.headers.get("x-internal");
  if (internal !== "1") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const ip = new URL(req.url).searchParams.get("ip") ?? "";
  if (!ip) return NextResponse.json({ banned: false });

  const ban = await prisma.bannedIP.findUnique({ where: { ipAddress: ip } });
  if (!ban) return NextResponse.json({ banned: false });

  const active = !ban.bannedUntil || ban.bannedUntil > new Date();
  return NextResponse.json({ banned: active, reason: ban.reason });
}
