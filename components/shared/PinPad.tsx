"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { IconX } from "@/components/ui/icons";

/**
 * Numeric PIN pad — keys ≥44px, masked display, focus rings.
 * Used by both /cashier/login and /kitchen/login.
 */
export function PinPad({
  onSubmit,
  submitting,
  error,
  length = 4,
}: {
  onSubmit: (pin: string) => void;
  submitting?: boolean;
  error?: string | null;
  length?: number;
}) {
  const [pin, setPin] = useState("");

  function press(digit: string) {
    if (submitting || pin.length >= length) return;
    const next = pin + digit;
    setPin(next);
    if (next.length === length) {
      onSubmit(next);
    }
  }

  function backspace() {
    if (submitting) return;
    setPin((p) => p.slice(0, -1));
  }

  function clear() {
    if (submitting) return;
    setPin("");
  }

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];

  return (
    <div className="mx-auto w-full max-w-xs">
      {/* Masked display */}
      <div
        className="mb-6 flex h-14 items-center justify-center gap-3 rounded-md border border-border bg-muted"
        aria-label="PIN entry"
        aria-live="polite"
      >
        {Array.from({ length }).map((_, i) => (
          <span
            key={i}
            className={cn(
              "h-3.5 w-3.5 rounded-full",
              i < pin.length
                ? "bg-primary"
                : "border-2 border-border bg-surface",
            )}
          />
        ))}
      </div>

      {error && (
        <p
          className="mb-4 rounded-md bg-chip-danger-bg px-3 py-2 text-center text-sm text-chip-danger-fg"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="grid grid-cols-3 gap-3">
        {keys.map((k, idx) => {
          if (k === "") return <span key={idx} aria-hidden="true" />;
          if (k === "⌫") {
            return (
              <button
                key={idx}
                type="button"
                onClick={backspace}
                disabled={submitting}
                aria-label="Delete last digit"
                className="flex min-h-[56px] items-center justify-center rounded-md bg-muted text-xl font-semibold text-text transition-colors hover:bg-surface focus-visible-ring disabled:opacity-50"
              >
                <IconX size={20} />
              </button>
            );
          }
          return (
            <button
              key={idx}
              type="button"
              onClick={() => press(k)}
              disabled={submitting}
              className="flex min-h-[56px] items-center justify-center rounded-md border border-border bg-surface text-2xl font-bold text-text transition-colors hover:bg-muted focus-visible-ring disabled:opacity-50"
            >
              {k}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={clear}
        disabled={submitting || pin.length === 0}
        className="mt-3 min-h-[44px] w-full rounded-md py-2.5 text-sm font-medium text-text-muted transition-colors hover:text-text focus-visible-ring disabled:opacity-40"
      >
        Clear
      </button>
    </div>
  );
}
