import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, ArrowRight, X, Mail } from "lucide-react";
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

  // Forgot Password Drawer state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);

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

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault();
    setForgotError(null);
    setForgotLoading(true);
    try {
      // Simulate API request or trigger actual reset flow
      await new Promise((resolve) => setTimeout(resolve, 800));
      setForgotSuccess(true);
    } catch (err: unknown) {
      setForgotError(err instanceof Error ? err.message : "요청에 실패했습니다");
    } finally {
      setForgotLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen grid bg-[#F3F4F6] lg:grid-cols-2 overflow-hidden">
      {/* Left Pane - Branding & Description (AS-IS layout) */}
      <section className="hidden flex-col items-center justify-center px-12 bg-[#F3F4F6] lg:flex border-r border-slate-200">
        <div className="flex flex-col items-center max-w-lg text-center">
          {/* Large AS-IS Logo Mark */}
          <div className="mb-6 flex flex-col items-center">
            <svg width="84" height="84" viewBox="0 0 48 48" fill="none" className="mb-4">
              <path
                d="M24 4C14 4 8 12 8 22c0 8 4 14 10 17 2 1 4 3 6 5 2-2 4-4 6-5 6-3 10-9 10-17C40 12 34 4 24 4Z"
                fill="#4A6CF7"
                opacity="0.95"
              />
              <path
                d="M18 20c0-4 3-7 6-7s6 3 6 7-3 7-6 7"
                stroke="white"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Didim<span className="text-[#4A6CF7]">AgentBuilder</span>
            </h2>
          </div>
          
          <h1 className="mt-2 text-3xl font-extrabold leading-snug text-slate-900 break-keep">
            차세대 AI 에이전트
            <br />
            개발 플랫폼
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-500">
            스케줄러 기반 자동화, 최신 MCP 프로토콜 지원, 그리고
            <br />
            다양한 Agent 프레임워크 통합으로 무한한 가능성을 구현하세요.
          </p>
        </div>
      </section>

      {/* Right Pane - Login Form */}
      <section className="flex items-center justify-center bg-white px-6 py-12">
        <form onSubmit={handleSubmit} className="w-full max-w-[360px] space-y-5">
          <div className="mb-2 lg:hidden flex justify-center">
            <BrandMark />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 uppercase tracking-wider" htmlFor="username">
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
              className="h-11 rounded-lg border-slate-200 focus-visible:ring-[#4A6CF7]/20 focus-visible:border-[#4A6CF7]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 uppercase tracking-wider" htmlFor="password">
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
                className="h-11 pr-10 rounded-lg border-slate-200 focus-visible:ring-[#4A6CF7]/20 focus-visible:border-[#4A6CF7]"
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

          <div className="flex items-center">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-500 cursor-pointer select-none">
              <Checkbox
                checked={saveId}
                onCheckedChange={(v) => setSaveId(v === true)}
                id="save-id"
                className="border-slate-300 data-[state=checked]:bg-[#4A6CF7] data-[state=checked]:border-[#4A6CF7]"
              />
              아이디 저장
            </label>
          </div>

          {error && (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <Button
            type="submit"
            size="lg"
            className="w-full h-11 bg-[#4A6CF7] hover:bg-[#3B5DE8] text-white font-semibold rounded-lg shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            disabled={loading}
          >
            {loading ? "로그인 중..." : "DidimAgentBuilder 시작하기"}
            {!loading && <ArrowRight className="h-4 w-4" />}
          </Button>

          <button
            type="button"
            onClick={() => {
              setForgotOpen(true);
              setForgotSuccess(false);
              setForgotEmail("");
              setForgotError(null);
            }}
            className="block w-full text-center text-xs font-medium text-slate-500 hover:text-[#4A6CF7] transition-colors cursor-pointer"
          >
            비밀번호를 잊으셨나요?
          </button>
          <p className="text-center text-[11px] text-slate-400">
            계정 문의 및 지원은 IT 관리자에게 연락하세요
          </p>

          <div className="border-t border-slate-100 pt-5">
            <button
              type="button"
              disabled
              title="관리자 콘솔은 이 SPA 범위 밖입니다"
              className="w-full py-2.5 bg-[#E8EDFF] text-[#4A6CF7] font-semibold text-xs rounded-lg transition-colors text-center opacity-85 cursor-not-allowed"
            >
              관리자 콘솔 접근
            </button>
          </div>
        </form>
      </section>

      {/* Forgot Password Slide Panel (AS-IS Drawer) */}
      {forgotOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/35 transition-opacity"
          onClick={() => setForgotOpen(false)}
        />
      )}
      <div
        className={`fixed inset-y-0 right-0 z-50 w-full max-w-[400px] bg-white shadow-2xl transform transition-transform duration-300 ease-in-out flex flex-col ${
          forgotOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">비밀번호 찾기</h3>
          <button
            type="button"
            onClick={() => setForgotOpen(false)}
            className="p-1 rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {forgotSuccess ? (
            <div className="text-center py-8 space-y-4">
              <div className="mx-auto w-12 h-12 bg-green-50 rounded-full flex items-center justify-center text-green-500">
                <Mail className="h-6 w-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-900">링크 전송 완료</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                입력하신 이메일({forgotEmail})로
                <br />
                비밀번호 재설정 링크가 전송되었습니다.
              </p>
              <Button
                type="button"
                variant="outline"
                className="mt-4 rounded-lg text-xs"
                onClick={() => setForgotOpen(false)}
              >
                닫기
              </Button>
            </div>
          ) : (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <p className="text-xs text-slate-500 leading-relaxed">
                가입된 이메일 주소를 입력하시면 비밀번호를 다시 설정할 수 있는 임시 발급 또는 초기화 링크를 보내드립니다.
              </p>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700" htmlFor="forgot-email">
                  가입 이메일
                </label>
                <Input
                  id="forgot-email"
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="이메일 주소를 입력해주세요."
                  required
                  className="h-10 rounded-lg text-xs"
                />
              </div>

              {forgotError && (
                <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-lg border border-red-100">
                  {forgotError}
                </p>
              )}

              <Button
                type="submit"
                className="w-full h-10 bg-[#4A6CF7] hover:bg-[#3B5DE8] text-white text-xs font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
                disabled={forgotLoading}
              >
                {forgotLoading ? "요청 중..." : "재설정 링크 전송"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

