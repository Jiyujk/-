import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function HistoryPage({ params }: Props) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);

  const doc = await prisma.document.findFirst({
    where: { slug: decodedSlug },
    include: {
      revisions: {
        orderBy: { revNum: "desc" },
        include: { author: { select: { username: true } } },
      },
    },
  });

  if (!doc) notFound();

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-2 mb-6">
        <Link href={`/wiki/${encodeURIComponent(doc.slug)}`} className="text-amber-600 hover:underline">
          {doc.title}
        </Link>
        <span className="text-gray-400">›</span>
        <h1 className="text-xl font-bold">편집 역사</h1>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg divide-y divide-gray-100">
        {doc.revisions.map((rev) => (
          <div key={rev.id} className="px-4 py-3 flex items-center justify-between">
            <div>
              <span className="font-mono text-sm text-gray-500 mr-3">r{rev.revNum}</span>
              <span className="text-sm text-gray-800">{rev.summary ?? "편집"}</span>
            </div>
            <div className="text-xs text-gray-400 flex items-center gap-3">
              <span>
                {rev.author?.username ?? (
                  <span className="font-mono bg-gray-100 px-1 rounded">{rev.authorIp}</span>
                )}
              </span>
              <span>{new Date(rev.createdAt).toLocaleString("ko-KR")}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
