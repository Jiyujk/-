import { prisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const [totalDocs, junkDocs, activeBans, totalUsers] = await Promise.all([
    prisma.document.count({ where: { isDeleted: false } }),
    prisma.document.count({ where: { isJunk: true, isDeleted: false } }),
    prisma.bannedIP.count(),
    prisma.user.count(),
  ]);

  const recentDocs = await prisma.document.findMany({
    where: { isDeleted: false },
    orderBy: { createdAt: "desc" },
    take: 10,
    include: { creator: { select: { username: true } } },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">관리자 대시보드</h1>

      <div className="grid grid-cols-4 gap-4 mb-8">
        {[
          { label: "전체 문서", value: totalDocs, href: "/" },
          { label: "뻘문서 대기", value: junkDocs, href: "/admin/junk", color: "text-red-600" },
          { label: "IP 차단", value: activeBans, href: "/admin/bans", color: "text-orange-600" },
          { label: "전체 사용자", value: totalUsers, href: "/admin/users" },
        ].map(({ label, value, href, color }) => (
          <Link
            key={label}
            href={href}
            className="bg-white border border-gray-200 rounded-lg p-4 hover:border-gray-300"
          >
            <div className={`text-3xl font-bold ${color ?? "text-gray-800"}`}>{value}</div>
            <div className="text-sm text-gray-500 mt-1">{label}</div>
          </Link>
        ))}
      </div>

      <div className="bg-white border border-gray-200 rounded-lg">
        <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
          <h2 className="font-semibold">최근 생성 문서</h2>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500 border-b border-gray-100">
              <th className="px-4 py-2">제목</th>
              <th className="px-4 py-2">작성자</th>
              <th className="px-4 py-2">IP</th>
              <th className="px-4 py-2">생성일</th>
              <th className="px-4 py-2">액션</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {recentDocs.map((doc) => (
              <tr key={doc.id} className="hover:bg-gray-50">
                <td className="px-4 py-2">
                  <Link href={`/wiki/${encodeURIComponent(doc.slug)}`} className="text-blue-600 hover:underline">
                    {doc.title}
                  </Link>
                </td>
                <td className="px-4 py-2 text-gray-600">{doc.creator?.username ?? "비로그인"}</td>
                <td className="px-4 py-2 font-mono text-xs">{doc.creatorIp}</td>
                <td className="px-4 py-2 text-gray-500">{new Date(doc.createdAt).toLocaleDateString("ko-KR")}</td>
                <td className="px-4 py-2">
                  <JunkButton docId={doc.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function JunkButton({ docId }: { docId: string }) {
  return (
    <Link
      href={`/admin/junk?flag=${docId}`}
      className="px-2 py-1 text-xs bg-red-100 text-red-600 rounded hover:bg-red-200"
    >
      뻘문서 처리
    </Link>
  );
}
