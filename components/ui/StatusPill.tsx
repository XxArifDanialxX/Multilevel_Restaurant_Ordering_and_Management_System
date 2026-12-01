import { cn } from "@/lib/utils";

export type StatusTone =
  | "brand"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral"
  | "elapsed-ok"
  | "elapsed-warn"
  | "elapsed-late";

const tones: Record<StatusTone, string> = {
  brand: "bg-chip-brand-bg text-chip-brand-fg",
  success: "bg-chip-success-bg text-chip-success-fg",
  warning: "bg-chip-warning-bg text-chip-warning-fg",
  danger: "bg-chip-danger-bg text-chip-danger-fg",
  info: "bg-chip-info-bg text-chip-info-fg",
  neutral: "bg-chip-neutral-bg text-chip-neutral-fg",
  "elapsed-ok": "bg-chip-neutral-bg text-chip-neutral-fg",
  "elapsed-warn": "bg-chip-warning-bg text-chip-warning-fg",
  "elapsed-late": "bg-chip-danger-bg text-chip-danger-fg",
};

/**
 * Status chip with built-in light/dark contrast-safe pairs.
 * Absorbs the old Badge + ElapsedBadge components.
 */
export function StatusPill({
  tone = "neutral",
  icon,
  children,
  className,
}: {
  tone?: StatusTone;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-xs px-2.5 py-1 text-xs font-extrabold md:text-sm",
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
