import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiJson } from "../lib/api";
import { useSession } from "../features/auth/session";

export function MePage() {
  const { data: me, refetch } = useSession();
  const navigate = useNavigate();
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (newPassword !== confirm) {
      setError("새 비밀번호가 일치하지 않습니다");
      return;
    }
    setLoading(true);
    try {
      await apiJson("/api/me/password", {
        method: "POST",
        body: JSON.stringify({
          current_password: oldPassword,
          new_password: newPassword,
        }),
      });
      setMessage("비밀번호가 변경되었습니다");
      setOldPassword("");
      setNewPassword("");
      setConfirm("");
      await refetch();
      if (me?.must_change_password) navigate("/agents", { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "변경에 실패했습니다");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg p-8">
      <h1 className="text-2xl font-semibold">내 정보</h1>
      <p className="mt-1 text-slate-500">{me?.username}</p>
      {me?.must_change_password && (
        <p className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          보안을 위해 비밀번호를 먼저 변경해주세요.
        </p>
      )}
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <h2 className="font-medium">비밀번호 변경</h2>
        <input
          type="password"
          placeholder="현재 비밀번호"
          value={oldPassword}
          onChange={(e) => setOldPassword(e.target.value)}
          required
          className="w-full rounded-md border border-slate-300 px-3 py-2"
        />
        <input
          type="password"
          placeholder="새 비밀번호"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
          className="w-full rounded-md border border-slate-300 px-3 py-2"
        />
        <input
          type="password"
          placeholder="새 비밀번호 확인"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
          className="w-full rounded-md border border-slate-300 px-3 py-2"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        {message && <p className="text-sm text-green-700">{message}</p>}
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "저장 중…" : "저장"}
        </button>
      </form>
    </div>
  );
}
