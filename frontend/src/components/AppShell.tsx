import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import clsx from "clsx";
import { useLogout, useSession } from "../features/auth/session";
import { useChatThreads } from "../lib/chatThreads";

export function AppShell() {
  const { data: me } = useSession();
  const logout = useLogout();
  const { data: threads } = useChatThreads();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="flex w-72 shrink-0 flex-col bg-slate-950 text-slate-100">
        <Link to="/agents" className="border-b border-slate-800 px-5 py-4">
          <div className="text-lg font-semibold tracking-tight">
            Agent<span className="text-blue-400">Builder</span>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">업무에 맞는 에이전트와 대화하세요</p>
        </Link>

        <div className="flex gap-2 px-3 py-3">
          <NavLink
            to="/agents"
            className={({ isActive }) =>
              clsx(
                "flex-1 rounded-md px-3 py-2 text-center text-sm",
                isActive ? "bg-slate-800 text-white" : "text-slate-300 hover:bg-slate-900",
              )
            }
          >
            에이전트
          </NavLink>
          <NavLink
            to="/chat"
            className={({ isActive }) =>
              clsx(
                "flex-1 rounded-md px-3 py-2 text-center text-sm",
                isActive ? "bg-slate-800 text-white" : "text-slate-300 hover:bg-slate-900",
              )
            }
          >
            채팅
          </NavLink>
        </div>

        <div className="px-4 pb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
          최근 채팅
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-2 pb-4">
          {(threads?.items ?? []).slice(0, 30).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => navigate(`/chat/${t.id}`)}
              className="block w-full rounded-md px-3 py-2 text-left hover:bg-slate-900"
            >
              <div className="truncate text-sm text-slate-100">{t.title || "새 대화"}</div>
              <div className="truncate text-xs text-slate-500">{t.agent_name}</div>
            </button>
          ))}
          {!threads?.items?.length && (
            <p className="px-3 py-2 text-sm text-slate-500">아직 대화가 없습니다</p>
          )}
        </nav>

        <div className="border-t border-slate-800 px-4 py-3 text-sm">
          <div className="truncate text-slate-300">{me?.username}</div>
          <div className="mt-2 flex gap-2">
            <Link to="/notifications" className="text-xs text-slate-400 hover:text-white">
              알림
            </Link>
            <Link to="/me" className="text-xs text-slate-400 hover:text-white">
              내 정보
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="text-xs text-slate-400 hover:text-white"
            >
              로그아웃
            </button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <Outlet />
      </main>
    </div>
  );
}
