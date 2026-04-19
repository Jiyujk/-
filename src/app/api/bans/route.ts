import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { banIp, banUser } from "@/lib/moderation";
import { auth } from "@/lib/auth";

export async function GET() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  }

  const [ipBans, userBans] = await Promise.all([
    prisma.bannedIP.findMany({
      orderBy: { bannedAt: "desc" },
      include: { bannedBy: { select: { username: true } } },
    }),
    prisma.user.findMany({
      where: { isBanned: true },
      select: {
        id: true,
        username: true,
        email: true,
        isBanned: true,
        banUntil: true,
        banReason: true,
        lastIp: true,
      },
    }),
  ]);

  return NextResponse.json({ ipBans, userBans });
}

const banSchema = z.object({
  type: z.enum(["ip", "user"]),
  target: z.string(),
  reason: z.string().min(1),
  permanent: z.boolean().default(true),
  days: z.number().optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = banSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "입력값이 올바르지 않습니다." }, { status: 400 });
  }

  const { type, target, reason, permanent, days } = parsed.data;

  if (type === "ip") {
    await banIp(target, { permanent, days, reason, bannedById: session.user.id });
  } else {
    await banUser(target, { permanent, days, reason, bannedById: session.user.id });
  }

  return NextResponse.json({ ok: true });
}
