import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  }

  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");

  if (type === "ip") {
    await prisma.bannedIP.delete({ where: { id } });
  } else {
    await prisma.user.update({
      where: { id },
      data: { isBanned: false, banUntil: null, banReason: null },
    });
  }

  return NextResponse.json({ ok: true });
}
