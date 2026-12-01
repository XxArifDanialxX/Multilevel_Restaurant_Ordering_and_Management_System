"use client";

import { IconMinus, IconPlus } from "./icons";
import { cn } from "@/lib/utils";

type StepperProps = {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  /** Called when minus is pressed at `min` (e.g. remove the line). */
  onRemoveAtMin?: () => void;
  /** Accessible name of the quantity group (e.g. item name). */
  label: string;
  className?: string;
};

/**
 * Quantity stepper — every control ≥44px with focus rings.
 * At `min` (default 1), minus either removes (onRemoveAtMin) or disables.
 */
export function Stepper({
  value,
  onChange,
  min = 1,
  max = 50,
  onRemoveAtMin,
  label,
  className,
}: StepperProps) {
  const atMin = value <= min;

  return (
    <div
      className={cn("flex items-center gap-1", className)}
      role="group"
      aria-label={`${label} quantity`}
    >
      <button
        type="button"
        onClick={() => (atMin ? onRemoveAtMin?.() : onChange(value - 1))}
        disabled={atMin && !onRemoveAtMin}
        aria-label={atMin ? `Remove ${label}` : `Decrease ${label}`}
        className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-surface text-text transition-colors hover:bg-muted focus-visible-ring disabled:cursor-not-allowed disabled:opacity-40"
      >
        <IconMinus size={18} />
      </button>
      <span
        className="w-9 text-center text-sm font-bold tabular-nums text-text md:text-base"
        aria-live="polite"
      >
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`Add one ${label}`}
        className="flex h-11 w-11 items-center justify-center rounded-md bg-primary text-on-primary transition-colors hover:bg-primary-strong focus-visible-ring disabled:cursor-not-allowed disabled:opacity-40"
      >
        <IconPlus size={18} />
      </button>
    </div>
  );
}
