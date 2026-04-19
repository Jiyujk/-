"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import WikiEditor from "@/components/wiki/WikiEditor";

export default function EditDocPage() {
  const { slug } = useParams<{ slug: string }>();
  const decodedSlug = decodeURIComponent(slug);
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [docId, setDocId] = useState("");

  useEffect(() => {
    fetch(`/api/documents/${decodedSlug}`)
      .then((r) => r.json())
      .then((data) => {
        setTitle(data.title ?? "");
        setContent(data.revisions?.[0]?.content ?? "");
        setDocId(data.id ?? "");
        setFetching(false);
      });
  }, [decodedSlug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      setError("내용을 입력하세요.");
      return;
    }
    setLoading(true);
    setError("");

    const res = await fetch(`/api/documents/${docId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content, summary }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "편집에 실패했습니다.");
    } else {
      router.push(`/wiki/${encodeURIComponent(data.slug)}`);
      router.refresh();
    }
    setLoading(false);
  };

  if (fetching) {
    return <div className="text-center py-20 text-gray-400">불러오는 중...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-2">{title} — 편집</h1>
      <p className="text-sm text-gray-500 mb-6">제목은 변경할 수 없습니다.</p>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">내용</label>
          <WikiEditor initialContent={content} onChange={setContent} />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">편집 요약</label>
          <input
            type="text"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="어떤 내용을 수정했나요? (선택)"
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:border-amber-500 text-sm"
          />
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-amber-500 text-white rounded hover:bg-amber-600 font-medium disabled:opacity-50"
          >
            {loading ? "저장 중..." : "편집 저장"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="px-6 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
          >
            취소
          </button>
        </div>
      </form>
    </div>
  );
}
