"use client";

import { OrderCardShell } from "@/components/ui/OrderCardShell";
import { StatusPill } from "@/components/ui/StatusPill";
import { formatRM, timeAgo, cn } from "@/lib/utils";
import {
  IconCash,
  IconCheck,
  IconQR,
  IconTable,
  IconTakeaway,
} from "@/components/ui/icons";
import type { OrderDto } from "@/lib/hooks/use-orders";

/** Read-only order card for cashier "In Kitchen" / "Completed Today" tabs. */
export function ReadOnlyOrderCard({ order }: { order: OrderDto }) {
  const statusTone =
    order.status === "completed"
      ? "success"
      : order.status === "paid"
        ? "info"
        : "warning";
  const statusLabel =
    order.status === "completed"
      ? "Completed"
      : order.status === "paid"
        ? "Paid · waiting"
        : "Cooking";

  return (
    <OrderCardShell
      variant="readonly"
      header={
        <>
          <span className="text-lg font-extrabold tracking-tight text-text md:text-xl">#{order.id}</span>
          <StatusPill
            tone="brand"
            icon={
              order.isTakeaway ? (
                <IconTakeaway size={14} />
              ) : (
                <IconTable size={14} />
              )
            }
          >
            {order.isTakeaway
              ? "Takeaway"
              : `Table ${order.tableNumber ?? "?"}`}
          </StatusPill>
          <StatusPill tone={statusTone}>{statusLabel}</StatusPill>
          {order.paymentMethod && (
            <StatusPill
              tone="success"
              icon={
                order.paymentMethod === "cash" ? (
                  <IconCash size={13} />
                ) : (
                  <IconQR size={13} />
                )
              }
            >
              {order.paymentMethod === "cash" ? "Cash" : "QR"}
            </StatusPill>
          )}
        </>
      }
      meta={
        <span className="text-xs text-text-muted">{timeAgo(order.createdAt)}</span>
      }
    >
      <ul className="space-y-2 pb-3">
        {order.items.map((item) => (
          <li
            key={item.id}
            className={cn(
              "flex items-center justify-between gap-2 text-sm",
              item.itemStatus === "done"
                ? "text-text-muted line-through"
                : "text-text",
            )}
          >
            <span>
              {item.quantity}× {item.name}
            </span>
            {item.itemStatus === "done" && (
              <IconCheck
                size={14}
                className="shrink-0 text-success-fg no-underline"
                aria-hidden="true"
              />
            )}
          </li>
        ))}
      </ul>

      <div className="mb-4 flex items-center justify-between border-t border-border pt-3">
        <span className="text-sm font-medium text-text-muted">Total</span>
        <span className="text-lg font-bold tabular-nums text-text">
          {formatRM(order.totalCents)}
        </span>
      </div>
    </OrderCardShell>
  );
}
