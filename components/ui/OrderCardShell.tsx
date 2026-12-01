import { cn } from "@/lib/utils";

type OrderCardShellProps = {
  variant: "awaiting" | "readonly" | "kds";
  /** Top row: order number + pills. */
  header: React.ReactNode;
  /** Right-aligned meta (elapsed/time-ago). */
  meta?: React.ReactNode;
  children: React.ReactNode;
  /** Bottom action area (e.g. Pay button). */
  footer?: React.ReactNode;
  className?: string;
};

export function OrderCardShell({
  variant,
  header,
  meta,
  children,
  footer,
  className,
}: OrderCardShellProps) {
  return (
    <article
      className={cn(
        "flex min-w-0 flex-col overflow-hidden rounded-[18px] border border-border bg-surface shadow-card transition-shadow",
        variant === "readonly" && "hover:shadow-raised",
        className,
      )}
    >
      <header className="flex items-start justify-between gap-2 border-b border-border bg-surface-raised px-4 py-4 md:px-5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">{header}</div>
        {meta && <div className="shrink-0">{meta}</div>}
      </header>

      <div className="flex-1 px-4 pt-3 md:px-5">{children}</div>

      {footer && (
        <footer className="border-t border-border bg-surface-raised px-4 py-4 md:px-5">
          {footer}
        </footer>
      )}
    </article>
  );
}
