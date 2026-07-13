import { useMemo, useState } from "react";
import { Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  Bell,
  Calendar,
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
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [q, setQ] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const isChatRoute = location.pathname.startsWith("/chat");

  const filtered = useMemo(() => {
    const items = threads?.items ?? [];
    if (!q.trim()) return items;
    const n = q.trim().toLowerCase();
    return items.filter(
      (t) =>
        t.title.toLowerCase().includes(n) || t.agent_name.toLowerCase().includes(n),
    );
  }, [threads, q]);

  // Initials for avatar
  const userInitials = me?.username ? me.username.slice(0, 2).toUpperCase() : "U";

  return (
    <div className="flex min-h-screen bg-[#F8F9FB]">
      {/* Sidebar */}
      <aside
        className={`flex shrink-0 flex-col bg-[#2B2D35] text-white transition-[width] duration-300 ease-in-out border-r border-[#1F2126] ${
          collapsed ? "w-[72px]" : "w-[280px]"
        }`}
      >
        <div className="flex items-center justify-between gap-2 px-4 py-4">
          {!collapsed ? (
            <Link to="/agents" className="transition-opacity hover:opacity-90">
              <BrandMark light />
            </Link>
          ) : (
            <Link to="/agents" className="mx-auto text-[#4A6CF7]">
              <MessageSquare className="h-6 w-6" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="rounded-md p-1.5 text-slate-400 hover:bg-[#353841] hover:text-white transition-colors"
            aria-label="사이드바 접기/펼치기"
          >
            <PanelLeft className="h-4 w-4" />
          </button>
        </div>

        {!collapsed && (
          <>
            {/* Search Input */}
            <div className="px-3 pb-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="에이전트 검색"
                  className="h-9 border-0 bg-[#353841] pl-9 text-slate-100 placeholder:text-slate-400 focus-visible:ring-[#4A6CF7]/40 rounded-lg text-xs"
                />
              </div>
            </div>

            {/* Sidebar Title (Route-aware: 최근 채팅 vs 채팅 이력) */}
            <div className="px-4 pb-2 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {isChatRoute ? "채팅 이력" : "최근 채팅"}
            </div>
            
            {/* Recent Threads List */}
            <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-4">
              {filtered.slice(0, 40).map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => navigate(`/chat/${t.id}`)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-[#353841] transition-colors cursor-pointer ${
                    location.pathname === `/chat/${t.id}` ? "bg-[#353841]" : ""
                  }`}
                >
                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#353841] ${
                      idx % 3 === 0
                        ? "text-[#F59E0B]" // Amber for calendars
                        : idx % 3 === 1
                          ? "text-[#3B82F6]" // Blue for general messages
                          : "text-[#10B981]" // Emerald
                    }`}
                  >
                    {idx % 3 === 0 ? (
                      <Calendar className="h-4 w-4" />
                    ) : (
                      <MessageSquare className="h-4 w-4" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-semibold text-slate-100">
                        {t.title || "새 대화"}
                      </span>
                      <span className="shrink-0 text-[10px] text-slate-500 font-medium">
                        {formatRelativeKo(t.last_message_at || t.created_at)}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-slate-400">
                      {t.agent_name}
                    </span>
                  </span>
                </button>
              ))}
              {!filtered.length && (
                <p className="px-4 py-3 text-xs text-slate-500">아직 대화가 없습니다</p>
              )}
            </nav>
          </>
        )}
      </aside>

      {/* Main Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="flex h-14 items-center justify-end gap-2 px-6 bg-white border-b border-slate-100">
          <Link
            to="/notifications"
            className="rounded-full p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition-colors"
            aria-label="알림"
          >
            <Bell className="h-4 w-4" />
          </Link>
          
          {/* Profile Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center justify-center h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase cursor-pointer transition-colors"
              aria-label="프로필"
            >
              {userInitials}
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 z-20 mt-2 w-48 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl animate-in fade-in-50 slide-in-from-top-3 duration-200">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <span className="block text-[11px] text-slate-400 font-medium">로그인 계정</span>
                    <span className="block truncate text-xs font-bold text-slate-800 mt-0.5">{me?.username}</span>
                  </div>
                  <Link
                    to="/me"
                    className="block px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 font-medium transition-colors"
                    onClick={() => setMenuOpen(false)}
                  >
                    내 정보
                  </Link>
                  <button
                    type="button"
                    className="block w-full px-4 py-2 text-left text-xs text-red-600 hover:bg-red-50 font-semibold transition-colors cursor-pointer"
                    onClick={() => {
                      setMenuOpen(false);
                      void logout();
                    }}
                  >
                    로그아웃
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Contents */}
        <main className="min-h-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
