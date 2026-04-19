"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Navbar() {
  const { data: session } = useSession();
  const [query, setQuery] = useState("");
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <nav className="bg-amber-50 border-b-2 border-amber-400 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 flex items-center gap-4 h-14">
        <Link href="/" className="text-xl font-bold text-amber-700 shrink-0">
          🥜 땅콩위키
        </Link>

        <form onSubmit={handleSearch} className="flex-1 max-w-md flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="문서 검색..."
            className="flex-1 px-3 py-1.5 rounded border border-amber-300 text-sm focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            className="px-3 py-1.5 bg-amber-500 text-white rounded text-sm hover:bg-amber-600"
          >
            검색
          </button>
        </form>

        <div className="flex items-center gap-3 ml-auto shrink-0 text-sm">
          <Link href="/wiki/create" className="text-amber-700 hover:text-amber-900">
            새 문서
          </Link>
          {session ? (
            <>
              <span className="text-gray-600">{session.user.name}</span>
              {session.user.role === "ADMIN" && (
                <Link href="/admin" className="text-red-600 hover:text-red-800 font-medium">
                  관리자
                </Link>
              )}
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="text-gray-500 hover:text-gray-700"
              >
                로그아웃
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-amber-700 hover:text-amber-900">
                로그인
              </Link>
              <Link
                href="/signup"
                className="px-3 py-1 bg-amber-500 text-white rounded hover:bg-amber-600"
              >
                회원가입
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
