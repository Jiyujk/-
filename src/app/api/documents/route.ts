import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { extractIp } from "@/lib/ip";
import { toSlug } from "@/lib/slug";
import { detectJunk } from "@/lib/junk-detector";
import { handleJunkDocument } from "@/lib/moderation";
import { auth } from "@/lib/auth";

const SYSTEM_ADMIN_ID = "system";

const createSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1),
  summary: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") ?? "";
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = 20;

  const where = {
    isDeleted: false,
    ...(q
      ? {
          OR: [
            { title: { contains: q } },
          ],
        }
      : {}),
  };

  const [docs, total] = await Promise.all([
    prisma.document.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        slug: true,
        title: true,
        type: true,
        createdAt: true,
        updatedAt: true,
        creatorIp: true,
        creator: { select: { id: true, username: true } },
      },
    }),
    prisma.document.count({ where }),
  ]);

  return NextResponse.json({ docs, total, page, limit });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "입력값이 올바르지 않습니다." }, { status: 400 });
  }

  const { title, content, summary } = parsed.data;
  const ip = extractIp(req);
  const slug = toSlug(title);

  const existing = await prisma.document.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json({ error: "이미 존재하는 문서 제목입니다." }, { status: 409 });
  }

  const { score, reasons } = detectJunk(title, content);
  const junk = score >= parseFloat(process.env.JUNK_AUTO_DELETE_THRESHOLD ?? "0.7");

  const doc = await prisma.document.create({
    data: {
      slug,
      title,
      type: "WIKI",
      creatorId: session?.user?.id ?? null,
      creatorIp: ip,
      junkScore: score,
      isJunk: junk,
      revisions: {
        create: {
          content,
          summary: summary ?? "문서 생성",
          authorIp: ip,
          authorId: session?.user?.id ?? null,
          revNum: 1,
        },
      },
    },
  });

  if (junk) {
    const adminUser = await prisma.user.findFirst({ where: { role: "ADMIN" } });
    const adminId = adminUser?.id ?? SYSTEM_ADMIN_ID;
    if (adminUser) {
      await handleJunkDocument(doc.id, adminId);
    }
    return NextResponse.json(
      { error: "뻘문서로 판단되어 자동 삭제되었습니다.", reasons },
      { status: 400 }
    );
  }

  if (session?.user?.id) {
    await prisma.user.update({
      where: { id: session.user.id },
      data: { lastIp: ip },
    });
  }

  return NextResponse.json({ slug: doc.slug }, { status: 201 });
}
