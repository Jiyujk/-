import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const doc = await prisma.document.findFirst({
    where: { OR: [{ id }, { slug: id }] },
  });
  if (!doc) {
    return NextResponse.json({ error: "문서를 찾을 수 없습니다." }, { status: 404 });
  }

  const revisions = await prisma.revision.findMany({
    where: { documentId: doc.id },
    orderBy: { revNum: "desc" },
    include: { author: { select: { id: true, username: true } } },
  });

  return NextResponse.json(revisions);
}
