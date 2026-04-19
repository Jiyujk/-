import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { extractIp } from "@/lib/ip";

const schema = z.object({
  username: z.string().min(2).max(20),
  email: z.string().email(),
  password: z.string().min(6),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "입력값이 올바르지 않습니다." }, { status: 400 });
  }

  const { username, email, password } = parsed.data;

  const exists = await prisma.user.findFirst({
    where: { OR: [{ email }, { username }] },
  });
  if (exists) {
    return NextResponse.json({ error: "이미 사용 중인 이메일 또는 닉네임입니다." }, { status: 409 });
  }

  const hashed = await bcrypt.hash(password, 12);
  const ip = extractIp(req);

  await prisma.user.create({
    data: { username, email, password: hashed, lastIp: ip },
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}
