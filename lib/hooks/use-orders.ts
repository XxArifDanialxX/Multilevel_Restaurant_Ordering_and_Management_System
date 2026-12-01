import useSWR from "swr";
import { fetcher } from "./use-menu";
import type { OrderStatus } from "@/lib/constants";

export type OrderItemDto = {
  id: number;
  menuItemId: number | null;
  name: string;
  unitPriceCents: number;
  quantity: number;
  itemStatus: "pending" | "done";
  doneAt: string | null;
  /** Present on the single-order endpoint (confirmation screen). */
  imageUrl?: string | null;
};

export type OrderDto = {
  id: number;
  tableId: number | null;
  /** Dine-in table number (e.g. 5); null for takeaway. */
  tableNumber: number | null;
  isTakeaway: boolean;
  status: OrderStatus;
  /** Set once the cashier confirms: cash or qr. */
  paymentMethod?: "cash" | "qr" | null;
  /** Optional customer note from the cart sheet (max 300 chars). */
  customerNote?: string | null;
  totalCents: number;
  createdAt: string;
  paidAt: string | null;
  completedAt: string | null;
  items: OrderItemDto[];
};

export type OrdersResponse = { orders: OrderDto[] };

/**
 * Staff order list polling hook.
 * Cashier awaiting: ['pending_payment'] @3s · KDS: ['paid','kitchen_processing'] @4s
 */
export function useOrders(statuses: OrderStatus[], intervalMs: number) {
  const qs = statuses.join(",");
  return useSWR<OrdersResponse>(
    `/api/orders?status=${encodeURIComponent(qs)}`,
    fetcher,
    {
      refreshInterval: intervalMs,
      refreshWhenHidden: false,
      keepPreviousData: true,
      dedupingInterval: 1000,
    },
  );
}
