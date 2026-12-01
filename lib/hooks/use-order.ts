import useSWR from "swr";
import { fetcher } from "./use-menu";
import type { OrderDto } from "./use-orders";

type OrderResponse = { order: OrderDto };

/**
 * Single order polling — customer confirmation screen @4s.
 * Returns the unwrapped `order` alongside SWR state.
 */
export function useOrder(orderId: number | null, intervalMs: number) {
  const swr = useSWR<OrderResponse>(
    orderId ? `/api/orders/${orderId}` : null,
    fetcher,
    {
      refreshInterval: orderId ? intervalMs : 0,
      refreshWhenHidden: false,
      keepPreviousData: true,
      dedupingInterval: 1000,
    },
  );

  return {
    ...swr,
    order: swr.data?.order ?? null,
  };
}
