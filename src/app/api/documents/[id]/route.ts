import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { extractIp } from "@/lib/ip";
import { detectJunk } from "@/lib/junk-detector";
import { handleJunkDocument } from "@/lib/moderation";
import { auth } from "@/lib/auth";

const editSchema = z.object({
  content: z.string().min(1),
  summary: z.string().optional(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const doc = await prisma.document.findFirst({
    where: { OR: [{ id }, { slug: id }], isDeleted: false },
    include: {
      creator: { select: { id: true, username: true } },
      person: true,
      revisions: {
        orderBy: { revNum: "desc" },
        take: 1,
        select: { content: true, revNum: true, createdAt: true },
      },
    },
  });

  if (!doc) {
    return NextResponse.json({ error: "문서를 찾을 수 없습니다." }, { status: 404 });
  }

  return NextResponse.json(doc);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await auth();
  const body = await req.json();
  const parsed = editSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "입력값이 올바르지 않습니다." }, { status: 400 });
  }

  const { content, summary } = parsed.data;
  const ip = extractIp(req);

  const doc = await prisma.document.findFirst({
    where: { OR: [{ id }, { slug: id }], isDeleted: false },
    include: { revisions: { orderBy: { revNum: "desc" }, take: 1 } },
  });
  if (!doc) {
    return NextResponse.json({ error: "문서를 찾을 수 없습니다." }, { status: 404 });
  }

  const nextRevNum = (doc.revisions[0]?.revNum ?? 0) + 1;
  const { score } = detectJunk(doc.title, content);
  const junk =
    score >= parseFloat(process.env.JUNK_AUTO_DELETE_THRESHOLD ?? "0.7");

  await prisma.$transaction([
    prisma.revision.create({
      data: {
        documentId: doc.id,
        content,
        summary: summary ?? "편집",
        authorIp: ip,
        authorId: session?.user?.id ?? null,
        revNum: nextRevNum,
      },
    }),
    prisma.document.update({
      where: { id: doc.id },
      data: { junkScore: score, isJunk: junk },
    }),
  ]);

  if (junk) {
    const adminUser = await prisma.user.findFirst({ where: { role: "ADMIN" } });
    if (adminUser) {
      await handleJunkDocument(doc.id, adminUser.id);
      return NextResponse.json(
        { error: "편집된 내용이 뻘문서로 판단되어 삭제되었습니다." },
        { status: 400 }
      );
    }
  }

  if (session?.user?.id) {
    await prisma.user.update({
      where: { id: session.user.id },
      data: { lastIp: ip },
    });
  }

  return NextResponse.json({ ok: true, slug: doc.slug });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  }

  await prisma.document.update({
    where: { id },
    data: { isDeleted: true, deletedAt: new Date(), deletedReason: "관리자 삭제" },
  });

  return NextResponse.json({ ok: true });
}
