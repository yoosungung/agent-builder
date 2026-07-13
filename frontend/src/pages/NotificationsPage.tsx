import { Bell } from "lucide-react";

export function NotificationsPage() {
  return (
    <div className="mx-auto max-w-lg p-10 text-center">
      <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400">
        <Bell className="h-5 w-5" />
      </div>
      <h1 className="text-xl font-semibold">알림</h1>
      <p className="mt-3 text-sm text-slate-500">읽지 않은 알림이 없습니다.</p>
      <p className="mt-2 text-xs text-slate-400">
        알림 API는 아직 연동되지 않았습니다. 추후 서버 지원 시 이곳에 표시됩니다.
      </p>
    </div>
  );
}
