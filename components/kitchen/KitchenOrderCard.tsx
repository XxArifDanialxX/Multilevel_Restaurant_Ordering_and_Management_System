"use client";

import { useState } from "react";
import { useSWRConfig } from "swr";
import { ElapsedBadge } from "./ElapsedBadge";
import { StatusPill } from "@/components/ui/StatusPill";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { IconTable, IconTakeaway } from "@/components/ui/icons";
import { cn, elapsedMinutes } from "@/lib/utils";
import type { OrderDto, OrdersResponse } from "@/lib/hooks/use-orders";

const kitchenOrdersKey = "/api/orders?status=paid%2Ckitchen_processing";

export function KitchenOrderCard({ order }: { order: OrderDto }) {
  const { mutate } = useSWRConfig();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [completing, setCompleting] = useState(false);

  const allDone =
    order.items.length > 0 && order.items.every((i) => i.itemStatus === "done");

  async function call(path: string, busyValue: number): Promise<boolean> {
    setBusyId(busyValue);
    setError(null);
    try {
      const res = await fetch(path, { method: "PATCH" });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(
          body.error === "items_pending"
            ? "Mark all items done first."
            : body.error === "invalid_transition"
              ? "Order already updated. Refresh the board."
              : res.status === 401
                ? "Session expired. Log in again."
                : res.status === 403
                  ? "This account cannot update kitchen orders."
                  : res.status === 404
                    ? "Order item not found. Refresh the board."
                    : `Update failed (HTTP ${res.status}).`,
        );
      }
      const result = (await res.json()) as {
        order: Partial<OrderDto> & Pick<OrderDto, "id" | "status">;
      };
      try {
        await mutate(
          kitchenOrdersKey,
          (current: OrdersResponse | undefined) => current && {
            orders: current.orders
              .filter((existing) => existing.id !== result.order.id || result.order.status !== "completed")
              .map((existing) => existing.id === result.order.id
                ? { ...existing, ...result.order, tableNumber: existing.tableNumber }
                : existing),
          },
          { revalidate: false },
        );
      } catch {
        // The server saved the action; the next poll will refresh the board.
      }
      void mutate(kitchenOrdersKey).catch(() => {});
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error. Try again.");
      return false;
    } finally {
      setBusyId(null);
    }
  }

  function markItem(itemId: number, done: boolean) {
    call(
      `/api/orders/${order.id}/items/${itemId}/${done ? "done" : "undo"}`,
      itemId,
    );
  }

  async function confirmComplete() {
    setCompleting(true);
    const ok = await call(`/api/orders/${order.id}/complete`, -2);
    setCompleting(false);
    if (ok) setConfirmOpen(false);
  }

  const doneCount = order.items.filter((i) => i.itemStatus === "done").length;
  const processing = order.status === "kitchen_processing";
  const overdue = elapsedMinutes(order.createdAt) >= 20;
  const pct =
    order.items.length > 0
      ? Math.round((doneCount / order.items.length) * 100)
      : 0;

  return (
    <>
      <article className={cn("flex min-w-0 flex-col overflow-hidden rounded-[18px] border bg-surface shadow-card", overdue ? "border-chip-danger-fg/60" : "border-border")}>
        <header className="border-b border-border bg-surface-raised px-4 py-4 sm:px-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-lg font-extrabold tracking-[-0.045em] text-text md:text-xl">#{order.id}</p>
              <p className="mt-0.5 text-[11px] text-text-muted">Order received {new Date(order.createdAt).toLocaleTimeString("en-MY", { hour: "2-digit", minute: "2-digit", hour12: false })}</p>
            </div>
            <StatusPill tone={processing ? "success" : "warning"} className="shrink-0">
              {processing ? "Cooking" : "Not started"}
            </StatusPill>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-extrabold tracking-[0.06em] text-on-primary md:text-sm">
              {order.isTakeaway ? <IconTakeaway size={16} /> : <IconTable size={16} />}
              {order.isTakeaway ? "TAKEAWAY" : `TABLE ${String(order.tableNumber ?? "?").padStart(2, "0")}`}
            </span>
            <ElapsedBadge createdAt={order.createdAt} />
          </div>
        </header>

        <ul className="flex-1 space-y-1 px-4 py-3 sm:px-5">
          {order.items.map((item) => {
            const done = item.itemStatus === "done";
            const busy = busyId === item.id;
            return (
              <li
                key={item.id}
                className={cn(
                  "flex min-h-[64px] flex-wrap items-center gap-2 rounded-[11px] px-2 py-2.5 transition-colors min-[440px]:flex-nowrap",
                  done
                    ? "bg-chip-success-bg"
                    : "bg-transparent",
                )}
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface-raised text-sm font-extrabold tabular-nums text-primary">{item.quantity}×</span>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "text-sm font-bold leading-snug md:text-base",
                      done ? "text-text-muted line-through" : "text-text",
                    )}
                  >
                    {item.name}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => markItem(item.id, !done)}
                  disabled={busy}
                  className={cn(
                    "min-h-[44px] shrink-0 rounded-lg px-3 py-2 text-xs font-extrabold transition-colors duration-150 focus-visible-ring md:text-sm",
                    "disabled:opacity-50",
                    "border border-green/40 bg-green-light text-chip-success-fg hover:bg-surface-raised",
                  )}
                  aria-label={done ? `Undo ${item.name}` : `Mark ${item.name} done`}
                >
                  {busy ? "…" : done ? "Undo" : "Done"}
                </button>
              </li>
            );
          })}
        </ul>

        {order.customerNote && (
          <div className="mx-4 mb-3 rounded-lg border-l-2 border-primary bg-surface-raised p-3 sm:mx-5">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-text-muted">
              Customer note
            </p>
            <p className="mt-1 text-sm italic text-text">{order.customerNote}</p>
          </div>
        )}

        {error && (
          <p
            className="mx-4 mt-3 rounded-md bg-chip-danger-bg px-3 py-2 text-xs text-chip-danger-fg"
            role="alert"
          >
            {error}
          </p>
        )}

        <footer className="border-t border-border bg-surface-raised px-4 py-4 sm:px-5">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs font-bold text-text-muted md:text-sm">
            <span>{doneCount} of {order.items.length} items done</span>
            <span className="tabular-nums text-green">{pct}%</span>
          </div>
          <div role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Order progress" className="mb-3 h-2 w-full overflow-hidden rounded-full bg-border">
            <div className="h-full rounded-full bg-green transition-all duration-300" style={{ width: `${pct}%` }} />
          </div>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={!allDone || busyId !== null}
            className={cn(
              "min-h-[48px] w-full rounded-[10px] px-4 py-3 text-sm font-extrabold transition-colors duration-150 focus-visible-ring md:text-base",
              allDone
                ? "bg-[linear-gradient(125deg,rgba(30,95,85,.96),rgba(26,71,75,.93))] text-white shadow-[0_8px_20px_rgba(30,91,85,.18)] hover:brightness-110"
                : "cursor-not-allowed bg-border text-text-muted disabled:opacity-80",
            )}
          >
            {allDone ? "Complete order" : `Complete order · ${doneCount}/${order.items.length}`}
          </button>
        </footer>
      </article>

      <ConfirmModal
        open={confirmOpen}
        tone="kitchen"
        title={`Complete order #${order.id}?`}
        description="All items are done — this closes the ticket and removes it from the board."
        confirmLabel="Complete Order"
        cancelLabel="Cancel"
        busy={completing}
        onConfirm={confirmComplete}
        onClose={() => {
          if (!completing) setConfirmOpen(false);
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
