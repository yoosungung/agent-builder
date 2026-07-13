import { ArrowUp, ChevronDown, Paperclip } from "lucide-react";
import { cn } from "../lib/cn";

interface ChatComposerProps {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

/** AS-IS style chat input: paperclip + textarea + 자동 + send */
export function ChatComposer({
  value,
  onChange,
  onSend,
  disabled,
  placeholder = "메시지를 입력하세요.",
  className,
}: ChatComposerProps) {
  const canSend = Boolean(value.trim()) && !disabled;

  return (
    <div
      className={cn(
        "rounded-2xl border border-brand/40 bg-white px-4 py-3 shadow-sm focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15",
        className,
      )}
    >
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={2}
        className="w-full resize-none border-0 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (canSend) onSend();
          }
        }}
      />
      <div className="mt-2 flex items-center justify-between">
        <button
          type="button"
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label="첨부"
        >
          <Paperclip className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"
          >
            자동
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!canSend}
            onClick={onSend}
            aria-label="보내기"
            className={cn(
              "grid h-9 w-9 place-items-center rounded-full transition-colors",
              canSend ? "bg-brand text-white hover:bg-brand-hover" : "bg-slate-200 text-slate-400",
            )}
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
