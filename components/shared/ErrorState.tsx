"use client";

import { Button } from "@/components/ui/Button";
import { IconAlert } from "@/components/ui/icons";

/** Theme-aware error state (works on light, dark, and KDS surfaces). */
export function ErrorState({
  message = "Something went wrong.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-4 px-4 py-12 text-center"
      role="alert"
    >
      <IconAlert size={28} className="text-danger-fg" />
      <p className="text-sm text-text md:text-base">{message}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
