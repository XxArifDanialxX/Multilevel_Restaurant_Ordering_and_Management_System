import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  eyebrow?: string;
  title: string;
  headingLevel?: 1 | 2 | 3;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  /** Render white text for gradient/dark hero bands. */
  onDark?: boolean;
  /** Gold accent rule under the heading (Vibrant & Block-based). */
  accent?: boolean;
  /** Eyebrow color: brand (default) or brass (admin glassmorphism). */
  eyebrowTone?: "primary" | "brass";
};

/**
 * Page/section heading with optional eyebrow — guarantees a real
 * heading element (fixes missing-h1 issues when used with level 1).
 */
export function SectionHeading({
  eyebrow,
  title,
  headingLevel = 1,
  description,
  action,
  className,
  onDark = false,
  accent = false,
  eyebrowTone = "primary",
}: SectionHeadingProps) {
  const Heading = `h${headingLevel}` as "h1" | "h2" | "h3";

  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p
            className={cn(
              "text-xs font-semibold uppercase tracking-[0.14em]",
              onDark
                ? "text-white/80"
                : eyebrowTone === "brass"
                  ? "text-brass-600"
                  : "text-primary",
            )}
          >
            {eyebrow}
          </p>
        )}
        <Heading
          className={cn(
            headingLevel === 1 && "text-xl font-bold tracking-tight md:text-2xl",
            headingLevel === 2 && "text-lg font-bold tracking-tight md:text-xl",
            headingLevel === 3 && "text-base font-bold tracking-tight md:text-lg",
            onDark && "text-white",
          )}
        >
          {title}
        </Heading>
        {accent && (
          <span
            aria-hidden="true"
            className={cn(
              "mt-1.5 block h-1 w-14 rounded-full",
              onDark ? "bg-gold-300" : "bg-gold-400",
            )}
          />
        )}
        {description && (
          <p
            className={cn(
              "mt-1 text-sm md:text-base",
              onDark ? "text-white/80" : "text-text-muted",
            )}
          >
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
