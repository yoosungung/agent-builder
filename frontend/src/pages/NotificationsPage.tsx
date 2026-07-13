import { useState } from "react";
import { Bell } from "lucide-react";
import { cn } from "../lib/cn";

export function NotificationsPage() {
  const [filter, setFilter] = useState<"all" | "unread">("all");

  return (
    <div className="mx-auto max-w-4xl px-8 pb-16 pt-6 space-y-6">
      {/* Page Header */}
      <header>
        <h1 className="text-xl font-bold text-slate-900">알림</h1>
        <p className="mt-1 text-xs text-slate-500 font-medium">
          시스템 및 에이전트 관련 최신 소식을 확인하세요.
        </p>
      </header>

      {/* Filter Tabs & Mark All Read Action */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={cn(
              "rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
              filter === "all"
                ? "border-[#4A6CF7] bg-white text-[#4A6CF7]"
                : "border-slate-200 bg-white text-slate-500 hover:border-slate-300",
            )}
          >
            전체
          </button>
          <button
            type="button"
            onClick={() => setFilter("unread")}
            className={cn(
              "rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
              filter === "unread"
                ? "border-[#4A6CF7] bg-white text-[#4A6CF7]"
                : "border-slate-200 bg-white text-slate-500 hover:border-slate-300",
            )}
          >
            읽지 않음
          </button>
        </div>

        <button
          type="button"
          className="rounded-lg border border-[#4A6CF7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#4A6CF7] hover:bg-[#E8EDFF] transition-colors cursor-pointer shadow-sm h-9"
          title="모든 알림 읽음 처리"
        >
          모두 읽음
        </button>
      </div>

      {/* Empty State Panel */}
      <div className="flex flex-col items-center justify-center text-center py-20">
        <div className="flex items-center justify-center h-16 w-16 rounded-full bg-slate-50 border border-slate-100 text-slate-300 mb-4 animate-pulse">
          <Bell className="h-7 w-7 stroke-[1.2]" />
        </div>
        <p className="text-xs font-semibold text-slate-400">알림이 없습니다.</p>
      </div>
    </div>
  );
}
