"use client";

import { useState } from "react";
import useSWR from "swr";

function toCents(value: string) {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  const cents = Number(BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, "0")));
  return Number.isSafeInteger(cents) && cents <= 2_147_483_647 ? cents : null;
}

export function ShiftControl() {
  const { data, error: loadError, mutate } = useSWR<{ shift: { id: number } | null }>(
    "/api/cashier/shifts",
    async (key: string) => {
      const response = await fetch(key);
      if (!response.ok) throw new Error("shift_failed");
      return response.json();
    },
  );
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    const value = toCents(amount);
    if (value === null) { setError("Enter a valid RM amount."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/cashier/shifts", {
        method: data?.shift ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data?.shift ? { countedCents: value } : { openingCents: value }),
      });
      if (!response.ok) { setError("Could not update the shift. Try again."); return; }
      setError("");
      setAmount("");
      await mutate();
    } catch { setError("Connection failed. Try again."); }
    finally { setBusy(false); }
  }

  return <div className="mb-5 rounded-xl border border-border bg-surface p-4">
    <p className="text-sm font-bold md:text-base">{data?.shift ? "Shift in progress" : "No open shift"}</p>
    <div className="mt-2 flex flex-wrap gap-2">
      <input aria-label={data?.shift ? "Counted cash in RM" : "Opening float in RM"} value={amount} onChange={event => setAmount(event.target.value)} inputMode="decimal" placeholder={data?.shift ? "Counted cash (RM)" : "Opening float (RM)"} className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-border bg-muted px-3 text-sm md:text-base" />
      <button disabled={busy || !data} onClick={submit} className="min-h-[44px] rounded-xl bg-green px-4 text-sm font-bold text-on-green disabled:opacity-50">{busy ? "Saving…" : data?.shift ? "Close shift" : "Open shift"}</button>
    </div>
    {(error || loadError) && <p role="alert" className="mt-2 text-sm text-chip-danger-fg">{error || "Could not load shift."}</p>}
  </div>;
}
