"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";

interface JunkDoc {
  id: string;
  slug: string;
  title: string;
  junkScore: number;
  createdAt: string;
  creatorIp: string;
  creator: { username: string } | null;
}

type BanType = "permanent" | "days";

export default function JunkQueuePage() {
  const [docs, setDocs] = useState<JunkDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [banType, setBanType] = useState<Record<string, BanType>>({});
  const [banDays, setBanDays] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/moderation/junk");
    const data = await res.json();
    setDocs(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleAction = async (docId: string, action: "delete" | "dismiss") => {
    const type = banType[docId] ?? "permanent";
    const days = type === "days" ? parseInt(banDays[docId] ?? "30") : undefined;

    await fetch("/api/moderation/junk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ documentId: docId, action, banDays: days }),
    });
    load();
  };

  return (
    <div>
      <h1 className="text-xl font-bold mb-6">뻘문서 처리 대기열</h1>

      {loading ? (
        <div className="text-gray-400 text-center py-12">불러오는 중...</div>
      ) : docs.length === 0 ? (
        <div className="text-center py-12 text-gray-400 bg-white border border-gray-200 rounded-lg">
          처리할 뻘문서가 없습니다.
        </div>
      ) : (
        <div className="space-y-4">
          {docs.map((doc) => (
            <div key={doc.id} className="bg-white border border-red-200 rounded-lg p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <Link href={`/wiki/${encodeURIComponent(doc.slug)}`} className="font-semibold text-blue-600 hover:underline">
                    {doc.title}
                  </Link>
                  <div className="text-xs text-gray-400 mt-1 flex gap-3">
                    <span>점수: <span className="text-red-500 font-medium">{(doc.junkScore * 100).toFixed(0)}%</span></span>
                    <span>작성자: {doc.creator?.username ?? <span className="font-mono">{doc.creatorIp}</span>}</span>
                    <span>IP: <span className="font-mono">{doc.creatorIp}</span></span>
                    <span>{new Date(doc.createdAt).toLocaleString("ko-KR")}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-gray-600">차단 기간:</span>
                  <select
                    value={banType[doc.id] ?? "permanent"}
                    onChange={(e) => setBanType((p) => ({ ...p, [doc.id]: e.target.value as BanType }))}
                    className="px-2 py-1 border border-gray-300 rounded text-sm"
                  >
                    <option value="permanent">영구 차단</option>
                    <option value="days">기간 지정</option>
                  </select>
                  {(banType[doc.id] ?? "permanent") === "days" && (
                    <input
                      type="number"
                      value={banDays[doc.id] ?? "30"}
                      onChange={(e) => setBanDays((p) => ({ ...p, [doc.id]: e.target.value }))}
                      min={1}
                      className="w-16 px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                  )}
                  {(banType[doc.id] ?? "permanent") === "days" && <span className="text-gray-500">일</span>}
                </div>

                <button
                  onClick={() => handleAction(doc.id, "delete")}
                  className="px-4 py-1.5 bg-red-500 text-white rounded text-sm hover:bg-red-600 font-medium"
                >
                  삭제 + 차단
                </button>
                <button
                  onClick={() => handleAction(doc.id, "dismiss")}
                  className="px-4 py-1.5 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300"
                >
                  무시 (정상 문서)
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
