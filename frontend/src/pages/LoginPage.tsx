import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, ArrowRight } from "lucide-react";
import { apiJson } from "../lib/api";
import { BrandMark } from "../components/BrandMark";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Checkbox } from "../components/ui/checkbox";

interface LoginResponse {
  user_id: number;
  username: string;
  role: string;
  must_change_password: boolean;
}

const SAVE_ID_KEY = "agent-builder.save-id";

export function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState(() => localStorage.getItem(SAVE_ID_KEY) ?? "");
  const [password, setPassword] = useState("");
  const [saveId, setSaveId] = useState(() => Boolean(localStorage.getItem(SAVE_ID_KEY)));
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (saveId) localStorage.setItem(SAVE_ID_KEY, username);
    else localStorage.removeItem(SAVE_ID_KEY);
  }, [saveId, username]);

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
    <div className="grid min-h-screen bg-[#F3F4F6] lg:grid-cols-2">
      <section className="hidden flex-col items-center justify-center px-12 lg:flex">
        <BrandMark className="mb-8 scale-125" />
        <h1 className="max-w-md text-center text-3xl font-bold leading-snug text-slate-900">
          차세대 AI 에이전트 개발 플랫폼
        </h1>
        <p className="mt-4 max-w-md text-center text-sm leading-relaxed text-slate-500">
          스케줄러 기반 자동화, 최신 MCP 프로토콜 지원, 그리고
          <br />
          다양한 Agent 프레임워크 통합으로 무한한 가능성을 구현하세요.
        </p>
      </section>

      <section className="flex items-center justify-center px-6 py-12">
        <form onSubmit={handleSubmit} className="w-full max-w-[360px] space-y-5">
          <div className="mb-2 lg:hidden">
            <BrandMark />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-900" htmlFor="username">
              이메일 주소
            </label>
            <Input
              id="username"
              type="email"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              placeholder="이메일 주소를 입력해주세요."
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-900" htmlFor="password">
              비밀번호
            </label>
            <div className="relative">
              <Input
                id="password"
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="비밀번호를 입력해주세요."
                required
                className="pr-10"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 grid w-10 place-items-center text-slate-400 hover:text-slate-600"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? "비밀번호 숨기기" : "비밀번호 보기"}
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <Checkbox
              checked={saveId}
              onCheckedChange={(v) => setSaveId(v === true)}
              id="save-id"
            />
            아이디 저장
          </label>

          {error && (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" className="w-full shadow-md" disabled={loading}>
            {loading ? "로그인 중..." : "DidimAgentBuilder 시작하기"}
            {!loading && <ArrowRight className="h-4 w-4" />}
          </Button>

          <button type="button" className="block w-full text-center text-sm text-slate-500 hover:text-slate-800">
            비밀번호를 잊으셨나요?
          </button>
          <p className="text-center text-xs text-slate-400">
            계정 문의 및 지원은 IT 관리자에게 연락하세요
          </p>

          <div className="border-t border-slate-200 pt-5">
            <Button type="button" variant="secondary" className="w-full" disabled title="관리자 콘솔은 이 SPA 범위 밖입니다">
              관리자 콘솔 접근
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
