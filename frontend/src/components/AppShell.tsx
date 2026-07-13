import { useMemo, useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import {
  Bell,
  Calendar,
  CircleUser,
  MessageSquare,
  PanelLeft,
  Search,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { useLogout, useSession } from "../features/auth/session";
import { useChatThreads } from "../lib/chatThreads";
import { formatRelativeKo } from "../lib/cn";
import { Input } from "./ui/input";

export function AppShell() {
  const { data: me } = useSession();
  const logout = useLogout();
  const { data: threads } = useChatThreads();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [q, setQ] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const filtered = useMemo(() => {
    const items = threads?.items ?? [];
    if (!q.trim()) return items;
    const n = q.trim().toLowerCase();
    return items.filter(
      (t) =>
        t.title.toLowerCase().includes(n) || t.agent_name.toLowerCase().includes(n),
    );
  }, [threads, q]);

  return (
    <div className="flex min-h-screen bg-surface">
      <aside
        className={`flex shrink-0 flex-col bg-sidebar text-white transition-[width] ${
          collapsed ? "w-[72px]" : "w-[280px]"
        }`}
      >
        <div className="flex items-center justify-between gap-2 px-4 py-4">
          {!collapsed ? (
            <Link to="/agents">
              <BrandMark light />
            </Link>
          ) : (
            <Link to="/agents" className="mx-auto text-brand">
              <MessageSquare className="h-6 w-6" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="rounded-md p-1.5 text-slate-400 hover:bg-sidebar-hover hover:text-white"
            aria-label="사이드바 접기/펼치기"
          >
            <PanelLeft className="h-4 w-4" />
          </button>
        </div>

        {!collapsed && (
          <>
            <div className="px-3 pb-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="에이전트 검색"
                  className="h-9 border-0 bg-[#3a3c45] pl-9 text-slate-100 placeholder:text-slate-400 focus-visible:ring-brand/40"
                />
              </div>
            </div>

            <div className="px-4 pb-2 text-xs text-slate-400">최근 채팅</div>
            <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-4">
              {filtered.slice(0, 40).map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => navigate(`/chat/${t.id}`)}
                  className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2.5 text-left hover:bg-sidebar-hover"
                >
                  <span
                    className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                      idx % 3 === 0 ? "bg-amber-500/20 text-amber-300" : "bg-brand/20 text-blue-300"
                    }`}
                  >
                    {idx % 3 === 0 ? (
                      <Calendar className="h-4 w-4" />
                    ) : (
                      <MessageSquare className="h-4 w-4" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                      <span className="truncate text-sm font-medium text-white">
                        {t.title || "새 대화"}
                      </span>
                      <span className="shrink-0 text-[11px] text-slate-500">
                        {formatRelativeKo(t.last_message_at || t.created_at)}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-slate-400">
                      {t.agent_name}
                    </span>
                  </span>
                </button>
              ))}
              {!filtered.length && (
                <p className="px-3 py-2 text-sm text-slate-500">아직 대화가 없습니다</p>
              )}
            </nav>
          </>
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-end gap-1 px-5">
          <Link
            to="/notifications"
            className="rounded-full p-2 text-slate-500 hover:bg-white hover:text-slate-800"
            aria-label="알림"
          >
            <Bell className="h-5 w-5" />
          </Link>
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="rounded-full p-2 text-slate-500 hover:bg-white hover:text-slate-800"
              aria-label="프로필"
            >
              <CircleUser className="h-5 w-5" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 z-20 mt-1 w-44 rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                <div className="truncate px-3 py-2 text-xs text-slate-500">{me?.username}</div>
                <Link
                  to="/me"
                  className="block px-3 py-2 text-sm hover:bg-slate-50"
                  onClick={() => setMenuOpen(false)}
                >
                  내 정보
                </Link>
                <button
                  type="button"
                  className="block w-full px-3 py-2 text-left text-sm hover:bg-slate-50"
                  onClick={() => void logout()}
                >
                  로그아웃
                </button>
              </div>
            )}
          </div>
        </header>
        <main className="min-h-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
