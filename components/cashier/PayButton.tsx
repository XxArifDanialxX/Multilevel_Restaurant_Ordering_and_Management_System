"use client";

import { useState } from "react";
import { PaymentMethodModal } from "./PaymentMethodModal";

/**
 * Payment button — opens the payment-method popup (choose cash/QR →
 * final confirmation). Replaces the old two-tap arm/confirm flow.
 */
export function PayButton({
  orderId,
  totalCents,
  onPaid,
}: {
  orderId: number;
  totalCents: number;
  onPaid?: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(125deg,rgba(30,95,85,.96),rgba(26,71,75,.93))] px-6 py-3 text-sm font-extrabold text-white shadow-[0_8px_20px_rgba(30,91,85,.18)] transition hover:brightness-110 focus-visible-ring disabled:cursor-not-allowed disabled:opacity-60 md:text-base"
      >
        Confirm payment
      </button>

      {open && (
        <PaymentMethodModal
          orderId={orderId}
          totalCents={totalCents}
          onClose={() => setOpen(false)}
          onPaid={onPaid}
        />
      )}
    </div>
  );
}
