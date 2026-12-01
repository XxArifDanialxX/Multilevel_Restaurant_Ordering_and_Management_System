"use client";

import { useEffect, useState } from "react";
import { RoleHeader } from "@/components/shared/RoleHeader";
import { Spinner } from "@/components/shared/Spinner";
import { ErrorState } from "@/components/shared/ErrorState";
import { KitchenOrderCard } from "@/components/kitchen/KitchenOrderCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { IconChefHat } from "@/components/ui/icons";
import { useStaffSession } from "@/lib/hooks/use-staff-session";
import { useOrders } from "@/lib/hooks/use-orders";
import { POLL_INTERVALS } from "@/lib/constants";
import { cn, elapsedMinutes } from "@/lib/utils";

type KitchenFilter = "all" | "paid" | "kitchen_processing" | "overdue";

const FILTERS: { id: KitchenFilter; label: string }[] = [
  { id: "all", label: "All orders" },
  { id: "paid", label: "Not started" },
  { id: "kitchen_processing", label: "Cooking" },
  { id: "overdue", label: "Over 20 min" },
];

export default function KitchenPage() {
  const [filter, setFilter] = useState<KitchenFilter>("all");
  const [query, setQuery] = useState("");
  const { data: me, error: meError, isValidating: checkingSession, mutate: retrySession } = useStaffSession();
  const sessionExpired = meError instanceof Error && meError.message === "request_failed_401";

  useEffect(() => {
    if (checkingSession) return;
    if (sessionExpired || (me && me.staff.role !== "kitchen")) {
      window.location.replace("/kitchen/login");
    }
  }, [me, checkingSession, sessionExpired]);

  // The KDS receives paid and kitchen_processing orders only.
  const { data, error, isLoading, mutate } = useOrders(
    ["paid", "kitchen_processing"],
    POLL_INTERVALS.kitchenMs,
  );

  if (meError && !sessionExpired) {
    return <div className="staff-ui min-h-dvh bg-background px-4 py-12 text-text"><ErrorState message="Couldn't check your session." onRetry={() => retrySession()} /></div>;
  }
  if (!me || checkingSession || sessionExpired || me.staff.role !== "kitchen") {
    return <div className="staff-ui min-h-dvh bg-background px-4 py-12 text-text"><Spinner label="Checking session…" /></div>;
  }

  const orders = data?.orders ?? [];
  const notStarted = orders.filter((o) => o.status === "paid").length;
  const cooking = orders.filter((o) => o.status === "kitchen_processing").length;
  const overdue = orders.filter((o) => elapsedMinutes(o.createdAt) >= 20).length;
  const counts: Record<KitchenFilter, number> = {
    all: orders.length,
    paid: notStarted,
    kitchen_processing: cooking,
    overdue,
  };
  const search = query.trim().toLocaleLowerCase("en");
  const visibleOrders = orders.filter((order) => {
    if (filter === "overdue" && elapsedMinutes(order.createdAt) < 20) return false;
    if (filter !== "all" && filter !== "overdue" && order.status !== filter) return false;
    if (!search) return true;
    return `${order.id} ${order.tableNumber ?? "takeaway"} ${order.items.map((item) => item.name).join(" ")}`
      .toLocaleLowerCase("en")
      .includes(search);
  });
  const stats = [
    { label: "Active orders", value: orders.length, hint: "Tickets in the kitchen", color: "text-text" },
    { label: "Not started", value: notStarted, hint: "Paid and waiting", color: "text-primary" },
    { label: "Cooking", value: cooking, hint: "Preparation underway", color: "text-green" },
    { label: "Over 20 min", value: overdue, hint: "Needs attention", color: "text-chip-danger-fg" },
  ];

  return (
    <div className="staff-ui flex min-h-dvh flex-col bg-background text-text">
      <RoleHeader role="kitchen" name={me.staff.name} />
      <main className="mx-auto w-full max-w-[1540px] flex-1 px-4 pb-12 pt-7 sm:px-6 lg:pt-9">
        <div className="mb-6">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.21em] text-brass-600">Kitchen · live orders</p>
          <h1 className="mt-2 text-[clamp(28px,3.4vw,47px)] font-extrabold leading-[1.12] tracking-[-0.065em]">
            Orders to prepare<span className="text-brass-500">.</span>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-text-muted md:text-base">
            Paid orders and dishes in progress, in one view.
          </p>
        </div>

        <section aria-label="Kitchen summary" className="mb-6 grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
          {stats.map((stat) => (
            <div key={stat.label} className="min-w-0 rounded-[17px] border border-border bg-surface-raised px-4 py-4 sm:px-5">
              <p className="text-[11px] font-semibold text-text-muted">{stat.label}</p>
              <p className={cn("mt-2 text-[32px] font-extrabold leading-none tabular-nums", stat.color)}>{stat.value}</p>
              <p className="mt-2 text-[10px] text-text-subtle sm:text-xs">{stat.hint}</p>
            </div>
          ))}
        </section>

        <section aria-label="Order filters" className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex max-w-full gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {FILTERS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={filter === option.id}
                onClick={() => setFilter(option.id)}
                className={cn(
                  "min-h-[44px] shrink-0 rounded-xl border px-4 py-2 text-xs font-extrabold transition-colors focus-visible-ring md:text-sm",
                  filter === option.id
                    ? "border-pine-500 bg-[linear-gradient(125deg,rgba(30,95,85,.96),rgba(26,71,75,.93))] text-white shadow-[0_8px_20px_rgba(30,91,85,.18)]"
                    : "border-border bg-surface text-text-muted hover:text-text",
                )}
              >
                {option.label} <span className="ml-1 tabular-nums">{counts[option.id]}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="flex min-h-[44px] min-w-0 flex-1 items-center rounded-xl border border-border bg-surface px-3 xl:w-56">
              <span className="sr-only">Search table, order, or dish</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search table / order"
                className="w-full min-w-0 bg-transparent text-sm text-text outline-none placeholder:text-text-subtle"
              />
            </label>
            <button type="button" onClick={() => mutate()} className="min-h-[44px] rounded-xl border border-border bg-surface px-4 text-xs font-extrabold text-text hover:bg-surface-raised focus-visible-ring md:text-sm">
              Refresh
            </button>
          </div>
        </section>

        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-lg font-extrabold tracking-tight text-text">{FILTERS.find((option) => option.id === filter)?.label}</h2>
          <p className="text-xs text-text-muted">{visibleOrders.length} shown · updates every {POLL_INTERVALS.kitchenMs / 1000}s</p>
        </div>

        {isLoading && !data && <Spinner label="Loading kitchen board…" />}
        {error && <ErrorState message="Couldn't load orders." onRetry={() => mutate()} />}
        {data && visibleOrders.length === 0 && (
          <EmptyState
            tone="dashed"
            icon={<IconChefHat size={28} />}
            title={orders.length === 0 ? "The kitchen is clear." : "No orders match this view."}
            description={orders.length === 0 ? "Paid orders appear here after the cashier confirms payment." : "Try another filter or search."}
          />
        )}
        {visibleOrders.length > 0 && (
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleOrders.map((order) => <KitchenOrderCard key={order.id} order={order} />)}
          </div>
        )}
      </main>
    </div>
  );
}
