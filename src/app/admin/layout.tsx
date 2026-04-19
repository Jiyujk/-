import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import Link from "next/link";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    redirect("/");
  }

  return (
    <div>
      <div className="flex gap-1 mb-6 bg-red-50 border border-red-200 rounded-lg p-3">
        <span className="text-red-600 font-semibold mr-3">관리자 패널</span>
        <Link
          href="/admin"
          className="px-3 py-1 text-sm rounded hover:bg-red-100 text-red-700"
        >
          대시보드
        </Link>
        <Link
          href="/admin/junk"
          className="px-3 py-1 text-sm rounded hover:bg-red-100 text-red-700"
        >
          뻘문서 큐
        </Link>
        <Link
          href="/admin/bans"
          className="px-3 py-1 text-sm rounded hover:bg-red-100 text-red-700"
        >
          차단 관리
        </Link>
        <Link
          href="/admin/users"
          className="px-3 py-1 text-sm rounded hover:bg-red-100 text-red-700"
        >
          사용자 관리
        </Link>
      </div>
      {children}
    </div>
  );
}
