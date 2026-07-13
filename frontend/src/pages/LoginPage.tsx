import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiJson } from "../lib/api";

interface LoginResponse {
  user_id: number;
  username: string;
  role: string;
  must_change_password: boolean;
}

export function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiJson<LoginResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      navigate(data.must_change_password ? "/me" : "/agents", { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "로그인에 실패했습니다");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden flex-col justify-center bg-gradient-to-br from-slate-100 via-blue-50 to-slate-200 px-16 lg:flex">
        <h1 className="text-4xl font-bold tracking-tight text-slate-900">
          Agent<span className="text-blue-600">Builder</span>
        </h1>
        <p className="mt-4 max-w-md text-lg text-slate-600">
          필요한 에이전트를 고르고, 바로 대화하세요. 복잡한 설정 없이도 업무를 시작할 수 있습니다.
        </p>
      </section>

      <section className="flex items-center justify-center px-6 py-12">
        <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
          <h2 className="text-2xl font-semibold text-slate-900">로그인</h2>
          <div>
            <label className="mb-1 block text-sm text-slate-600" htmlFor="username">
              사용자 이름
            </label>
            <input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
              className="w-full rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-slate-600" htmlFor="password">
              비밀번호
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              className="w-full rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          {error && (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "로그인 중…" : "시작하기"}
          </button>
          <p className="text-center text-xs text-slate-400">
            계정 문의는 IT 관리자에게 연락하세요
          </p>
        </form>
      </section>
    </div>
  );
}
