/** DidimAgentBuilder wordmark (AS-IS) */
export function BrandMark({ className = "", light = false }: { className?: string; light?: boolean }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <svg width="28" height="28" viewBox="0 0 48 48" fill="none" aria-hidden>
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
      <span className={`text-lg font-semibold tracking-tight ${light ? "text-white" : "text-slate-900"}`}>
        Didim<span className={light ? "text-blue-300" : "text-brand"}>AgentBuilder</span>
      </span>
    </div>
  );
}
