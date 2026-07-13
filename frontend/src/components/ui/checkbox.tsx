import type { InputHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

/** Lightweight checkbox styled like AS-IS (avoids heavy radix in tests) */
export function Checkbox({
  className,
  checked,
  onCheckedChange,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> & {
  checked?: boolean;
  onCheckedChange?: (v: boolean) => void;
}) {
  return (
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onCheckedChange?.(e.target.checked)}
      className={cn(
        "h-4 w-4 rounded-sm border border-slate-400 text-brand accent-[#4A6CF7]",
        className,
      )}
      {...props}
    />
  );
}
