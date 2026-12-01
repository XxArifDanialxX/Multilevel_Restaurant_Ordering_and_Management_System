"use client";

import { useCustomer } from "./CustomerContext";

/** Centered add-to-cart toast from the new menu design. */
export function Toast() {
  const { toast } = useCustomer();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-32 left-1/2 z-[80] max-w-[86%] -translate-x-1/2 rounded-full border border-border bg-background/85 px-5 py-3 text-[13px] font-semibold text-text shadow-lift backdrop-blur-2xl transition-all duration-300"
      style={{
        opacity: toast ? 1 : 0,
        transform: `translate(-50%, ${toast ? "0" : "26px"})`,
      }}
    >
      {toast ?? ""}
    </div>
  );
}
