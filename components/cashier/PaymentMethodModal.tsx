"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSWRConfig } from "swr";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { IconCash, IconQR, IconX } from "@/components/ui/icons";
import { formatRM, cn } from "@/lib/utils";

type Method = "cash" | "qr";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Cashier payment flow: step 1 = pick cash/QR (big SVG tiles),
 * step 2 = final confirmation, then PATCH /pay with the method.
 * Transient-failure hardening: one auto-retry on network errors/5xx,
 * specific error messages, stays on the confirm step for one-tap retry.
 */
export function PaymentMethodModal({
  orderId,
  totalCents,
  onClose,
  onPaid,
}: {
  orderId: number;
  totalCents: number;
  onClose: () => void;
  onPaid?: () => void;
}) {
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const [method, setMethod] = useState<Method | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (submitting || !method) return;
    setSubmitting(true);
    setError(null);

    let message = "Payment failed. Please try again.";

    for (let attempt = 0; attempt < 2; attempt++) {
      let res: Response;
      try {
        res = await fetch(`/api/orders/${orderId}/pay`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ paymentMethod: method }),
        });
      } catch {
        // fetch itself failed (offline / server restarting) → retry once
        if (attempt === 0) {
          await sleep(800);
          continue;
        }
        message = "Network error — check the connection and try again.";
        break;
      }

      if (res.ok) {
        // Payment SUCCEEDED — a failing list refresh must never show as failure
        try {
          await mutate(
            (key) => typeof key === "string" && key.startsWith("/api/orders"),
            undefined,
            { revalidate: true },
          );
        } catch {
          /* next poll will reconcile */
        }
        onPaid?.();
        onClose();
        setSubmitting(false);
        return;
      }

      // Server responded with an error
      const body = await res.json().catch(() => ({}));
      if (res.status >= 500 && attempt === 0) {
        await sleep(800); // transient server error (e.g. mid-recompile) → retry
        continue;
      }
      if (body.error === "invalid_transition") {
        message = "Already paid.";
      } else if (res.status === 401) {
        message = "Session expired — please log in again.";
        setTimeout(() => router.replace("/cashier/login"), 1200);
      } else if (res.status === 403) {
        message = "Not allowed — check your login.";
      } else {
        message = `Payment failed (HTTP ${res.status}). Please try again.`;
      }
      break;
    }

    setError(message);
    setSubmitting(false);
    // Stay on the confirm step so the cashier can retry with one tap
  }

  const methodMeta: Record<Method, { label: string; icon: React.ReactNode }> = {
    cash: { label: "Cash", icon: <IconCash size={44} /> },
    qr: { label: "QR", icon: <IconQR size={44} /> },
  };

  return (
    <>
      {/* Step 1 — choose payment method */}
      {!confirming && (
        <div
          className="fixed inset-0 z-[70] grid place-items-center bg-[#08120f]/80 p-4 backdrop-blur-[13px] animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pay-method-title"
        >
          <div className="w-full max-w-sm animate-fade-up rounded-[25px] border border-[#34413d] bg-[linear-gradient(160deg,#1b2523_0%,#141e1c_100%)] p-5 shadow-[0_35px_100px_rgba(0,0,0,.6),inset_0_1px_rgba(255,255,255,.06)] sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-primary">
                  Payment · order #{orderId}
                </p>
                <h3
                  id="pay-method-title"
                  className="mt-1 font-display text-xl font-black tracking-tight text-text sm:text-2xl"
                >
                  Choose payment method
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#34413d] bg-[#202c29] text-text-muted transition hover:border-[#4a5b54] hover:bg-[#273632] hover:text-text active:scale-95 focus-visible-ring"
              >
                <IconX size={18} strokeWidth={2.25} />
              </button>
            </div>

            <p className="mt-1 text-sm text-text-muted">
              Total:{" "}
              <span className="tnum font-bold text-text">
                {formatRM(totalCents)}
              </span>
            </p>

            {/* Two big method tiles */}
            <div className="mt-4 grid grid-cols-2 gap-3">
              {(Object.keys(methodMeta) as Method[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setMethod(m);
                    setConfirming(true);
                  }}
                  className={cn(
                    "flex min-h-[110px] flex-col items-center justify-center gap-2 rounded-2xl border-2 p-4 transition focus-visible-ring",
                    "border-[#34413d] bg-[#202c29] text-text hover:border-primary hover:bg-[#273632]",
                    "active:scale-[0.98]",
                  )}
                  aria-label={`Pay by ${methodMeta[m].label}`}
                >
                  <span className="text-primary" aria-hidden="true">
                    {methodMeta[m].icon}
                  </span>
                  <span className="text-base font-extrabold sm:text-lg">
                    {methodMeta[m].label}
                  </span>
                </button>
              ))}
            </div>

            <p className="mt-4 text-center text-[11px] text-text-muted">
              Confirm with the customer before continuing.
            </p>
          </div>
        </div>
      )}

      {/* Step 2 — final confirmation */}
      <ConfirmModal
        open={confirming}
        tone="kitchen"
        title="Confirm payment?"
        description={`${method ? methodMeta[method].label : ""} · ${formatRM(
          totalCents,
        )}. This method will be recorded on the order.`}
        confirmLabel="Confirm payment"
        cancelLabel="Back"
        busy={submitting}
        onConfirm={submit}
        onClose={() => {
          if (!submitting) setConfirming(false);
        }}
      >
        {error && (
          <p
            className="mt-3 rounded-lg bg-chip-danger-bg px-3 py-2 text-sm text-chip-danger-fg"
            role="alert"
          >
            {error}
          </p>
        )}
      </ConfirmModal>
    </>
  );
}
