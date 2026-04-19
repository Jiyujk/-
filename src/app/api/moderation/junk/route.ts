import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleJunkDocument } from "@/lib/moderation";
import { auth } from "@/lib/auth";

export async function GET() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  }

  const docs = await prisma.document.findMany({
    where: { isJunk: true, isDeleted: false },
    orderBy: { junkScore: "desc" },
    include: {
      creator: { select: { id: true, username: true } },
    },
  });

  return NextResponse.json(docs);
}

const actionSchema = z.object({
  documentId: z.string(),
  action: z.enum(["delete", "dismiss"]),
  banDays: z.number().optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "입력값이 올바르지 않습니다." }, { status: 400 });
  }

  const { documentId, action, banDays } = parsed.data;

  if (action === "delete") {
    await handleJunkDocument(documentId, session.user.id, banDays);
  } else {
    await prisma.document.update({
      where: { id: documentId },
      data: { isJunk: false, junkScore: 0 },
    });
  }

  return NextResponse.json({ ok: true });
}
