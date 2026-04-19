import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { extractIp } from "@/lib/ip";
import { toSlug } from "@/lib/slug";
import { detectJunk } from "@/lib/junk-detector";
import { handleJunkDocument } from "@/lib/moderation";
import { auth } from "@/lib/auth";

const schema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1),
  name: z.string().min(1),
  birthDate: z.string().optional(),
  nationality: z.string().optional(),
  occupation: z.string().optional(),
  bio: z.string().optional(),
  imageUrl: z.string().url().optional().or(z.literal("")),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "입력값이 올바르지 않습니다." }, { status: 400 });
  }

  const { title, content, name, birthDate, nationality, occupation, bio, imageUrl } =
    parsed.data;
  const ip = extractIp(req);
  const slug = toSlug(title);

  const existing = await prisma.document.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json({ error: "이미 존재하는 문서 제목입니다." }, { status: 409 });
  }

  const { score } = detectJunk(title, content);
  const junk = score >= parseFloat(process.env.JUNK_AUTO_DELETE_THRESHOLD ?? "0.7");

  const doc = await prisma.document.create({
    data: {
      slug,
      title,
      type: "PERSON",
      creatorId: session?.user?.id ?? null,
      creatorIp: ip,
      junkScore: score,
      isJunk: junk,
      revisions: {
        create: {
          content,
          summary: "인물 문서 생성",
          authorIp: ip,
          authorId: session?.user?.id ?? null,
          revNum: 1,
        },
      },
      person: {
        create: {
          name,
          birthDate: birthDate || null,
          nationality: nationality || null,
          occupation: occupation || null,
          bio: bio || null,
          imageUrl: imageUrl || null,
        },
      },
    },
  });

  if (junk) {
    const adminUser = await prisma.user.findFirst({ where: { role: "ADMIN" } });
    if (adminUser) {
      await handleJunkDocument(doc.id, adminUser.id);
    }
    return NextResponse.json({ error: "뻘문서로 판단되어 자동 삭제되었습니다." }, { status: 400 });
  }

  return NextResponse.json({ slug: doc.slug }, { status: 201 });
}
