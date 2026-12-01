import { cn } from "@/lib/utils";

type IconButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Accessible name — required (buttons here are icon-only). */
  label: string;
  size?: 44 | 48;
  /** React 19 ref-as-prop (focus management). */
  ref?: React.Ref<HTMLButtonElement>;
};

/** Square icon-only button (≥44px) with accessible label + focus ring. */
export function IconButton({
  label,
  size = 44,
  className,
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full",
        "border border-border bg-surface text-text-muted",
        "transition-colors hover:bg-muted hover:text-text",
        "focus-visible-ring disabled:cursor-not-allowed disabled:opacity-50",
        size === 44 ? "h-11 w-11" : "h-12 w-12",
        className,
      )}
      {...props}
    />
  );
}
