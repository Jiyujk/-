import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      isBanned: true,
      banUntil: true,
      createdAt: true,
      lastIp: true,
      _count: { select: { documents: true } },
    },
  });

  return (
    <div>
      <h1 className="text-xl font-bold mb-6">사용자 관리</h1>
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500 bg-gray-50 border-b border-gray-200">
              <th className="px-4 py-2">닉네임</th>
              <th className="px-4 py-2">이메일</th>
              <th className="px-4 py-2">권한</th>
              <th className="px-4 py-2">상태</th>
              <th className="px-4 py-2">문서</th>
              <th className="px-4 py-2">최근 IP</th>
              <th className="px-4 py-2">가입일</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="px-4 py-2 font-medium">{user.username}</td>
                <td className="px-4 py-2 text-gray-500">{user.email}</td>
                <td className="px-4 py-2">
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-medium ${
                      user.role === "ADMIN"
                        ? "bg-red-100 text-red-600"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {user.role === "ADMIN" ? "관리자" : "일반"}
                  </span>
                </td>
                <td className="px-4 py-2">
                  {user.isBanned ? (
                    <span className="text-red-500 text-xs">
                      차단{user.banUntil ? ` (~${new Date(user.banUntil).toLocaleDateString("ko-KR")})` : " (영구)"}
                    </span>
                  ) : (
                    <span className="text-green-500 text-xs">정상</span>
                  )}
                </td>
                <td className="px-4 py-2 text-gray-500">{user._count.documents}</td>
                <td className="px-4 py-2 font-mono text-xs text-gray-400">{user.lastIp ?? "-"}</td>
                <td className="px-4 py-2 text-gray-400">{new Date(user.createdAt).toLocaleDateString("ko-KR")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
