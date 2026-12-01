"use client";

import { OrderCardShell } from "@/components/ui/OrderCardShell";
import { StatusPill } from "@/components/ui/StatusPill";
import { PayButton } from "./PayButton";
import { formatRM, timeAgo } from "@/lib/utils";
import { IconTable, IconTakeaway } from "@/components/ui/icons";
import type { OrderDto } from "@/lib/hooks/use-orders";

/** Awaiting-payment order card: items, total, elapsed, Pay button. */
export function AwaitingOrderCard({ order }: { order: OrderDto }) {
  return (
    <OrderCardShell
      variant="awaiting"
      header={
        <>
          <span className="text-lg font-extrabold tracking-tight text-text md:text-xl">
            #{order.id}
          </span>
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
        </>
      }
      meta={
        <span className="text-xs text-text-muted md:text-sm">
          {timeAgo(order.createdAt)}
        </span>
      }
      footer={<PayButton orderId={order.id} totalCents={order.totalCents} />}
    >
      <ul className="mb-4 space-y-2">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-start justify-between gap-2 text-sm md:text-base">
            <span className="text-text">
              <span className="font-semibold">{item.quantity}×</span>{" "}
              {item.name}
            </span>
            <span className="shrink-0 tabular-nums text-text-muted">
              {formatRM(item.unitPriceCents * item.quantity)}
            </span>
          </li>
        ))}
      </ul>

      {order.customerNote && (
        <div className="mb-3 rounded-md border border-border bg-muted px-3 py-2">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-primary">
            Customer note
          </p>
          <p className="mt-0.5 text-sm italic text-text">{order.customerNote}</p>
        </div>
      )}

      <div className="mb-4 flex items-center justify-between border-t border-border pt-3">
        <span className="text-sm font-medium text-text-muted md:text-base">
          Total
        </span>
        <span className="text-xl font-bold tabular-nums text-text md:text-2xl">
          {formatRM(order.totalCents)}
        </span>
      </div>
    </OrderCardShell>
  );
}
