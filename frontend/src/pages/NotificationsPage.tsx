export function NotificationsPage() {
  return (
    <div className="mx-auto max-w-lg p-10 text-center">
      <h1 className="text-2xl font-semibold">알림</h1>
      <p className="mt-3 text-slate-500">읽지 않은 알림이 없습니다.</p>
      <p className="mt-2 text-xs text-slate-400">
        알림 API는 아직 연동되지 않았습니다. 추후 서버 지원 시 이곳에 표시됩니다.
      </p>
    </div>
  );
}
