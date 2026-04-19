import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import WikiRenderer from "@/components/wiki/WikiRenderer";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function WikiPage({ params }: Props) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);

  const doc = await prisma.document.findFirst({
    where: { slug: decodedSlug, isDeleted: false },
    include: {
      creator: { select: { id: true, username: true } },
      person: true,
      revisions: {
        orderBy: { revNum: "desc" },
        take: 1,
        select: { content: true, revNum: true, createdAt: true, authorIp: true, author: { select: { username: true } } },
      },
    },
  });

  if (!doc) notFound();

  const session = await auth();
  const latestRevision = doc.revisions[0];

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-start justify-between mb-2">
        <h1 className="text-3xl font-bold text-gray-900">{doc.title}</h1>
        <div className="flex gap-2 shrink-0 ml-4">
          <Link
            href={`/wiki/${encodeURIComponent(doc.slug)}/edit`}
            className="px-3 py-1 text-sm bg-amber-100 text-amber-700 rounded hover:bg-amber-200"
          >
            편집
          </Link>
          <Link
            href={`/wiki/${encodeURIComponent(doc.slug)}/history`}
            className="px-3 py-1 text-sm bg-gray-100 text-gray-600 rounded hover:bg-gray-200"
          >
            역사
          </Link>
          {session?.user?.role === "ADMIN" && (
            <form action={`/api/moderation/junk`} method="post">
              <AdminJunkButton docId={doc.id} />
            </form>
          )}
        </div>
      </div>

      <div className="text-xs text-gray-400 mb-6 flex items-center gap-3">
        <span>
          작성자:{" "}
          {doc.creator?.username ?? (
            <span className="font-mono bg-gray-100 px-1 rounded">{doc.creatorIp}</span>
          )}
        </span>
        <span>최종 수정: {new Date(doc.updatedAt).toLocaleDateString("ko-KR")}</span>
        {doc.type === "PERSON" && (
          <span className="bg-blue-100 text-blue-600 px-2 py-0.5 rounded">인물</span>
        )}
      </div>

      {doc.person && (
        <div className="float-right ml-6 mb-4 w-64 bg-gray-50 border border-gray-200 rounded-lg overflow-hidden">
          {doc.person.imageUrl && (
            <div className="relative w-full h-48">
              <Image
                src={doc.person.imageUrl}
                alt={doc.person.name}
                fill
                className="object-cover"
                unoptimized
              />
            </div>
          )}
          <div className="p-3 text-sm space-y-1">
            <div className="font-bold text-base">{doc.person.name}</div>
            {doc.person.birthDate && (
              <div><span className="text-gray-500">출생:</span> {doc.person.birthDate}</div>
            )}
            {doc.person.nationality && (
              <div><span className="text-gray-500">국적:</span> {doc.person.nationality}</div>
            )}
            {doc.person.occupation && (
              <div><span className="text-gray-500">직업:</span> {doc.person.occupation}</div>
            )}
            {doc.person.bio && (
              <div className="mt-2 text-gray-600 text-xs">{doc.person.bio}</div>
            )}
          </div>
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded-lg p-6">
        {latestRevision ? (
          <WikiRenderer content={latestRevision.content} />
        ) : (
          <p className="text-gray-400">내용이 없습니다.</p>
        )}
      </div>

      <div className="mt-4 text-xs text-gray-400 flex gap-3">
        {latestRevision && (
          <>
            <span>
              마지막 편집:{" "}
              {latestRevision.author?.username ?? (
                <span className="font-mono bg-gray-100 px-1 rounded">{latestRevision.authorIp}</span>
              )}
            </span>
            <span>{new Date(latestRevision.createdAt).toLocaleString("ko-KR")}</span>
            <span>rev.{latestRevision.revNum}</span>
          </>
        )}
      </div>
    </div>
  );
}

function AdminJunkButton({ docId }: { docId: string }) {
  return (
    <Link
      href={`/admin?junk=${docId}`}
      className="px-3 py-1 text-sm bg-red-100 text-red-600 rounded hover:bg-red-200"
    >
      뻘문서
    </Link>
  );
}
