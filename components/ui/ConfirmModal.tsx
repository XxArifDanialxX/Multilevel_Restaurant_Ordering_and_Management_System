"use client";

import { useEffect, useRef } from "react";
import { IconX } from "./icons";
import { cn } from "@/lib/utils";

/**
 * Shared confirmation dialog (cashier final payment confirm,
 * kitchen order-completed confirm). Escape closes; focus starts
 * on the confirm button and returns to the opener on close.
 */
export function ConfirmModal({
  open,
  title,
  description,
  children,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "default",
  busy = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description?: string;
  children?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "default" | "kitchen";
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const confirmRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    openerRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    confirmRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      openerRef.current?.focus?.();
    };
  }, [open, busy, onClose]);

  if (!open) return null;

  return (
    <div
      className={cn("fixed inset-0 z-[70] grid place-items-center p-4 backdrop-blur-[13px] animate-fade-in", tone === "kitchen" ? "bg-[#08120f]/80" : "bg-[rgba(7,38,44,.45)]")}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
    >
      <div className={cn("w-full max-w-sm animate-fade-up overflow-hidden rounded-[25px] border backdrop-blur-[38px]", tone === "kitchen" ? "border-[#4a5b54] bg-[#1b2523]/95 shadow-[0_35px_100px_rgba(0,0,0,.55),inset_0_1px_rgba(255,255,255,.06)]" : "border-white/80 bg-[linear-gradient(140deg,rgba(248,255,252,.84),rgba(225,242,237,.75))] shadow-[0_35px_100px_rgba(8,42,42,.27),inset_0_1px_rgba(255,255,255,.95)]")}>
        <div className="flex items-start justify-between gap-3 px-5 pb-1 pt-5">
          <h3
            id="confirm-title"
            className="font-display text-xl font-black tracking-tight text-text sm:text-2xl"
          >
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border text-text-muted transition hover:bg-muted active:scale-90 focus-visible-ring disabled:opacity-40"
          >
            <IconX size={16} />
          </button>
        </div>

        <div className="px-5 pb-5 pt-2">
          {description && (
            <p className="text-sm leading-relaxed text-text-muted md:text-base">
              {description}
            </p>
          )}
          {children}

          <div className="mt-5 flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="min-h-[48px] flex-1 rounded-[10px] border border-border bg-surface px-4 py-3 text-sm font-extrabold text-text transition hover:bg-muted focus-visible-ring disabled:opacity-40"
            >
              {cancelLabel}
            </button>
            <button
              ref={confirmRef}
              type="button"
              onClick={onConfirm}
              disabled={busy}
              className={cn(
                "min-h-[48px] flex-1 rounded-[10px] px-4 py-3 text-sm font-extrabold transition focus-visible-ring",
                "bg-[linear-gradient(125deg,rgba(30,95,85,.96),rgba(26,71,75,.93))] text-white shadow-[0_8px_20px_rgba(30,91,85,.18)] hover:brightness-110 disabled:opacity-50",
              )}
            >
              {busy ? "…" : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
