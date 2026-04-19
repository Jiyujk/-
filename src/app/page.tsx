import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

interface SearchParams {
  q?: string;
  page?: string;
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { q, page: pageStr } = await searchParams;
  const page = parseInt(pageStr ?? "1");
  const limit = 20;

  const where = {
    isDeleted: false,
    ...(q ? { title: { contains: q } } : {}),
  };

  const [docs, total] = await Promise.all([
    prisma.document.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        slug: true,
        title: true,
        type: true,
        updatedAt: true,
        creator: { select: { username: true } },
        creatorIp: true,
      },
    }),
    prisma.document.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return (
    <div>
      {q ? (
        <h1 className="text-2xl font-bold mb-6">
          &ldquo;{q}&rdquo; 검색 결과 ({total}건)
        </h1>
      ) : (
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-amber-700 mb-2">🥜 땅콩위키에 오신 것을 환영합니다</h1>
          <p className="text-gray-600">누구나 자유롭게 편집할 수 있는 한국어 위키입니다.</p>
          <div className="mt-4 flex gap-3">
            <Link
              href="/wiki/create"
              className="px-4 py-2 bg-amber-500 text-white rounded hover:bg-amber-600 text-sm font-medium"
            >
              새 문서 작성
            </Link>
            <Link
              href="/person/create"
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm font-medium"
            >
              인물 등록
            </Link>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200">
        <div className="px-4 py-3 border-b border-gray-200 bg-gray-50 rounded-t-lg">
          <h2 className="font-semibold text-gray-700">
            {q ? "검색 결과" : "최근 편집된 문서"}
          </h2>
        </div>
        {docs.length === 0 ? (
          <div className="px-4 py-8 text-center text-gray-500">
            {q ? "검색 결과가 없습니다." : "아직 작성된 문서가 없습니다."}
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {docs.map((doc) => (
              <li key={doc.slug}>
                <Link
                  href={`/wiki/${encodeURIComponent(doc.slug)}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-gray-50"
                >
                  <div className="flex items-center gap-2">
                    {doc.type === "PERSON" && (
                      <span className="text-xs bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded">인물</span>
                    )}
                    <span className="font-medium text-gray-800">{doc.title}</span>
                  </div>
                  <div className="text-xs text-gray-400 flex items-center gap-3">
                    <span>
                      {doc.creator?.username ?? (
                        <span className="font-mono">{doc.creatorIp}</span>
                      )}
                    </span>
                    <span>{new Date(doc.updatedAt).toLocaleDateString("ko-KR")}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-6">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`/?${q ? `q=${encodeURIComponent(q)}&` : ""}page=${p}`}
              className={`px-3 py-1 rounded text-sm ${
                p === page
                  ? "bg-amber-500 text-white"
                  : "bg-white border border-gray-300 text-gray-600 hover:bg-gray-50"
              }`}
            >
              {p}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
