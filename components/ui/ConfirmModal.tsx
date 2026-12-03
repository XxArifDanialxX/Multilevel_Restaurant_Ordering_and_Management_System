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
      className="fixed inset-0 z-[70] grid place-items-center bg-[#08120f]/80 p-4 backdrop-blur-[13px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
    >
      <div className="w-full max-w-sm animate-fade-up overflow-hidden rounded-[25px] border border-[#34413d] bg-[linear-gradient(160deg,#1b2523_0%,#141e1c_100%)] shadow-[0_35px_100px_rgba(0,0,0,.6),inset_0_1px_rgba(255,255,255,.06)]">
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
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#34413d] bg-[#202c29] text-text-muted transition hover:border-[#4a5b54] hover:bg-[#273632] hover:text-text active:scale-95 focus-visible-ring disabled:opacity-40"
          >
            <IconX size={18} strokeWidth={2.25} />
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
              className="min-h-[48px] flex-1 rounded-[10px] border border-[#34413d] bg-[#202c29] px-4 py-3 text-sm font-extrabold text-text transition hover:border-[#4a5b54] hover:bg-[#273632] focus-visible-ring disabled:opacity-40"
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
                "bg-[linear-gradient(125deg,#1e5f55,#184945)] text-white shadow-[0_8px_20px_rgba(0,0,0,.3)] hover:brightness-110 disabled:opacity-50",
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
