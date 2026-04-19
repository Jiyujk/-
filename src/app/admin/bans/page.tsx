"use client";

import { useEffect, useState, useCallback } from "react";

interface IpBan {
  id: string;
  ipAddress: string;
  bannedAt: string;
  bannedUntil: string | null;
  reason: string;
  bannedBy: { username: string };
}

interface UserBan {
  id: string;
  username: string;
  email: string;
  isBanned: boolean;
  banUntil: string | null;
  banReason: string | null;
  lastIp: string | null;
}

type Tab = "ip" | "user" | "add";
type BanTarget = "ip" | "user";

export default function BansPage() {
  const [tab, setTab] = useState<Tab>("ip");
  const [ipBans, setIpBans] = useState<IpBan[]>([]);
  const [userBans, setUserBans] = useState<UserBan[]>([]);
  const [newBan, setNewBan] = useState({ type: "ip" as BanTarget, target: "", reason: "", permanent: true, days: "30" });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/bans");
    const data = await res.json();
    setIpBans(data.ipBans ?? []);
    setUserBans(data.userBans ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const liftBan = async (id: string, type: BanTarget) => {
    await fetch(`/api/bans/${id}?type=${type}`, { method: "DELETE" });
    load();
  };

  const addBan = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/bans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: newBan.type,
        target: newBan.target,
        reason: newBan.reason,
        permanent: newBan.permanent,
        days: newBan.permanent ? undefined : parseInt(newBan.days),
      }),
    });
    setNewBan({ type: "ip", target: "", reason: "", permanent: true, days: "30" });
    load();
    setTab("ip");
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold">차단 관리</h1>
        <button
          onClick={() => setTab("add")}
          className="px-4 py-2 bg-red-500 text-white rounded text-sm hover:bg-red-600"
        >
          + 차단 추가
        </button>
      </div>

      <div className="flex gap-1 mb-4 border-b border-gray-200">
        {(["ip", "user"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm ${tab === t ? "border-b-2 border-red-500 text-red-600 font-medium" : "text-gray-500 hover:text-gray-700"}`}
          >
            {t === "ip" ? `IP 차단 (${ipBans.length})` : `유저 차단 (${userBans.length})`}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">불러오는 중...</div>
      ) : tab === "add" ? (
        <div className="bg-white border border-gray-200 rounded-lg p-6 max-w-lg">
          <h2 className="font-semibold mb-4">차단 추가</h2>
          <form onSubmit={addBan} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">차단 유형</label>
              <select
                value={newBan.type}
                onChange={(e) => setNewBan((p) => ({ ...p, type: e.target.value as BanTarget }))}
                className="w-full px-3 py-2 border border-gray-300 rounded"
              >
                <option value="ip">IP 차단</option>
                <option value="user">유저 차단 (유저 ID 입력)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {newBan.type === "ip" ? "IP 주소" : "유저 ID"}
              </label>
              <input
                type="text"
                value={newBan.target}
                onChange={(e) => setNewBan((p) => ({ ...p, target: e.target.value }))}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">차단 사유</label>
              <input
                type="text"
                value={newBan.reason}
                onChange={(e) => setNewBan((p) => ({ ...p, reason: e.target.value }))}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded"
              />
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={newBan.permanent}
                  onChange={(e) => setNewBan((p) => ({ ...p, permanent: e.target.checked }))}
                />
                영구 차단
              </label>
              {!newBan.permanent && (
                <div className="flex items-center gap-2 text-sm">
                  <input
                    type="number"
                    value={newBan.days}
                    onChange={(e) => setNewBan((p) => ({ ...p, days: e.target.value }))}
                    min={1}
                    className="w-16 px-2 py-1 border border-gray-300 rounded"
                  />
                  <span className="text-gray-500">일</span>
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <button type="submit" className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 text-sm">
                차단 적용
              </button>
              <button type="button" onClick={() => setTab("ip")} className="px-4 py-2 bg-gray-200 text-gray-700 rounded text-sm">
                취소
              </button>
            </div>
          </form>
        </div>
      ) : tab === "ip" ? (
        <div className="bg-white border border-gray-200 rounded-lg divide-y divide-gray-100">
          {ipBans.length === 0 ? (
            <div className="text-center py-8 text-gray-400">차단된 IP가 없습니다.</div>
          ) : (
            ipBans.map((ban) => (
              <div key={ban.id} className="px-4 py-3 flex items-center justify-between">
                <div>
                  <span className="font-mono font-medium">{ban.ipAddress}</span>
                  <div className="text-xs text-gray-400 mt-1">
                    사유: {ban.reason} | 차단: {new Date(ban.bannedAt).toLocaleDateString("ko-KR")}
                    {ban.bannedUntil ? ` ~ ${new Date(ban.bannedUntil).toLocaleDateString("ko-KR")}` : " (영구)"}
                  </div>
                </div>
                <button
                  onClick={() => liftBan(ban.id, "ip")}
                  className="px-3 py-1 text-sm bg-green-100 text-green-700 rounded hover:bg-green-200"
                >
                  차단 해제
                </button>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-lg divide-y divide-gray-100">
          {userBans.length === 0 ? (
            <div className="text-center py-8 text-gray-400">차단된 사용자가 없습니다.</div>
          ) : (
            userBans.map((user) => (
              <div key={user.id} className="px-4 py-3 flex items-center justify-between">
                <div>
                  <span className="font-medium">{user.username}</span>
                  <span className="text-gray-400 text-sm ml-2">({user.email})</span>
                  <div className="text-xs text-gray-400 mt-1">
                    사유: {user.banReason ?? "-"} |
                    {user.banUntil ? ` ${new Date(user.banUntil).toLocaleDateString("ko-KR")}까지` : " 영구 차단"}
                    {user.lastIp && <span> | IP: <span className="font-mono">{user.lastIp}</span></span>}
                  </div>
                </div>
                <button
                  onClick={() => liftBan(user.id, "user")}
                  className="px-3 py-1 text-sm bg-green-100 text-green-700 rounded hover:bg-green-200"
                >
                  차단 해제
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
