import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  tone?: "default" | "dashed";
  className?: string;
};

/** Consistent empty/zero-data state across all screens. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  tone = "default",
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 px-6 py-10 text-center",
        tone === "dashed" &&
          "rounded-card border border-dashed border-border bg-surface",
        className,
      )}
    >
      {icon && (
        <span className="text-text-muted" aria-hidden="true">
          {icon}
        </span>
      )}
      <p className="text-sm font-medium text-text md:text-base">{title}</p>
      {description && (
        <p className="text-xs text-text-muted md:text-sm">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
