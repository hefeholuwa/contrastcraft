import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "flex h-9 w-full rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-sm text-[var(--ui-text)] placeholder:text-[var(--ui-text-muted)] disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-[#B91C1C]",
        className
      )}
      {...props}
    />
  );
}
