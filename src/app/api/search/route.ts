import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  if (!q.trim()) return NextResponse.json([]);

  const docs = await prisma.document.findMany({
    where: {
      isDeleted: false,
      OR: [{ title: { contains: q } }],
    },
    orderBy: { updatedAt: "desc" },
    take: 20,
    select: { id: true, slug: true, title: true, type: true, updatedAt: true },
  });

  return NextResponse.json(docs);
}
