"use client";

import { useEffect, useState } from "react";
import { RoleHeader } from "@/components/shared/RoleHeader";
import { Spinner } from "@/components/shared/Spinner";
import { ErrorState } from "@/components/shared/ErrorState";
import { AwaitingOrderCard } from "@/components/cashier/AwaitingOrderCard";
import { ReadOnlyOrderCard } from "@/components/cashier/ReadOnlyOrderCard";
import { ShiftControl } from "@/components/cashier/ShiftControl";
import { EmptyState } from "@/components/ui/EmptyState";
import { IconChefHat, IconClock, IconCheck } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { useStaffSession } from "@/lib/hooks/use-staff-session";
import { useOrders } from "@/lib/hooks/use-orders";
import { POLL_INTERVALS, type OrderStatus } from "@/lib/constants";

type TabId = "awaiting" | "kitchen" | "completed";

const TABS: {
  id: TabId;
  label: string;
  statuses: OrderStatus[];
  interval: number;
  empty: string;
}[] = [
  {
    id: "awaiting",
    label: "Awaiting Payment",
    statuses: ["pending_payment"],
    interval: POLL_INTERVALS.cashierAwaitingMs,
    empty: "No orders waiting for payment.",
  },
  {
    id: "kitchen",
    label: "In Kitchen",
    statuses: ["paid", "kitchen_processing"],
    interval: POLL_INTERVALS.cashierHistoryMs,
    empty: "No orders in the kitchen right now.",
  },
  {
    id: "completed",
    label: "Completed Today",
    statuses: ["completed"],
    interval: POLL_INTERVALS.cashierHistoryMs,
    empty: "No completed orders today yet.",
  },
];

const TAB_EMPTY_ICONS: Record<TabId, React.ReactNode> = {
  awaiting: <IconClock size={28} />,
  kitchen: <IconChefHat size={28} />,
  completed: <IconCheck size={28} />,
};

export default function CashierDashboard() {
  const [tab, setTab] = useState<TabId>("awaiting");

  // Session guard (proxy.ts also covers this)
  const { data: me, error: meError, isValidating: checkingSession, mutate: retrySession } = useStaffSession();
  const sessionExpired = meError instanceof Error && meError.message === "request_failed_401";

  useEffect(() => {
    if (checkingSession) return;
    if (sessionExpired || (me && me.staff.role !== "cashier")) {
      window.location.replace("/cashier/login");
    }
  }, [me, checkingSession, sessionExpired]);

  const activeTab = TABS.find((t) => t.id === tab)!;
  const { data, error, isLoading, mutate } = useOrders(
    activeTab.statuses,
    activeTab.interval,
  );

  if (meError && !sessionExpired) {
    return <div className="staff-ui min-h-dvh bg-background px-4 py-12 text-text"><ErrorState message="Couldn't check your session." onRetry={() => retrySession()} /></div>;
  }
  if (!me || checkingSession || sessionExpired || me.staff.role !== "cashier") {
    return <div className="staff-ui min-h-dvh bg-background px-4 py-12 text-text"><Spinner label="Checking session…" /></div>;
  }

  const orders = data?.orders ?? [];

  return (
    <div className="staff-ui flex min-h-dvh flex-col bg-background text-text">
      <RoleHeader role="cashier" name={me.staff.name} />

      <main className="mx-auto w-full max-w-[1540px] flex-1 px-4 pb-12 pt-7 sm:px-6 lg:pt-9">
        <div className="mb-6">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.21em] text-brass-600">Cashier · live orders</p>
          <h1 className="mt-2 text-[clamp(28px,3.4vw,47px)] font-extrabold leading-[1.12] tracking-[-0.065em]">Payment and orders<span className="text-brass-500">.</span></h1>
          <p className="mt-2 text-sm leading-relaxed text-text-muted md:text-base">Confirm payment, then follow each order through the kitchen.</p>
        </div>
        <ShiftControl />

        <section aria-label="Current order view" className="mb-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-[17px] border border-border bg-surface-raised px-5 py-4">
            <p className="text-xs font-semibold text-text-muted md:text-sm">{activeTab.label}</p>
            <p className="mt-2 text-[32px] font-extrabold leading-none tabular-nums text-primary">{data ? orders.length : "—"}</p>
            <p className="mt-2 text-xs text-text-subtle">Orders in this view</p>
          </div>
          <div className="rounded-[17px] border border-border bg-surface-raised px-5 py-4">
            <p className="text-xs font-semibold text-text-muted md:text-sm">Next action</p>
            <p className="mt-2 text-lg font-extrabold text-text md:text-xl">{tab === "awaiting" ? "Confirm payment" : tab === "kitchen" ? "Track preparation" : "Review completed"}</p>
            <p className="mt-2 text-xs text-text-subtle">{tab === "awaiting" ? "Select cash or QR after collection" : tab === "kitchen" ? "Kitchen updates appear automatically" : "Today’s completed tickets"}</p>
          </div>
          <div className="rounded-[17px] border border-border bg-surface-raised px-5 py-4 sm:col-span-2 lg:col-span-1">
            <p className="text-xs font-semibold text-text-muted md:text-sm">Board refresh</p>
            <p className="mt-2 text-lg font-extrabold text-green md:text-xl">Live polling</p>
            <p className="mt-2 text-xs text-text-subtle">Every {activeTab.interval / 1000} seconds</p>
          </div>
        </section>

        <div
          role="tablist"
          aria-label="Order views"
          className="mb-5 flex max-w-full gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`cashier-tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls="cashier-tabpanel"
              onClick={() => setTab(t.id)}
              className={cn(
                "min-h-[44px] shrink-0 rounded-xl border px-4 py-2.5 text-xs font-extrabold transition-colors duration-150 md:text-sm",
                "focus-visible-ring",
                tab === t.id
                  ? "border-pine-500 bg-[linear-gradient(125deg,rgba(30,95,85,.96),rgba(26,71,75,.93))] text-white shadow-[0_8px_20px_rgba(30,91,85,.18)]"
                  : "border-border bg-surface text-text-muted hover:text-text",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-lg font-extrabold tracking-tight text-text">{activeTab.label}</h2>
          <button type="button" onClick={() => mutate()} className="min-h-[44px] rounded-xl border border-border bg-surface px-4 text-xs font-extrabold text-text hover:bg-surface-raised focus-visible-ring md:text-sm">Refresh</button>
        </div>

        <div
          id="cashier-tabpanel"
          role="tabpanel"
          aria-labelledby={`cashier-tab-${tab}`}
        >
          {isLoading && !data && <Spinner label="Loading orders…" />}
          {error && !data && (
            <ErrorState
              message="Couldn't load orders."
              onRetry={() => mutate()}
            />
          )}

          {data && orders.length === 0 && (
            <EmptyState
              tone="dashed"
              icon={TAB_EMPTY_ICONS[tab]}
              title={activeTab.empty}
              description={
                tab === "awaiting"
                  ? "New customer orders appear here automatically."
                  : undefined
              }
            />
          )}

          {orders.length > 0 && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {tab === "awaiting"
                ? orders.map((o) => <AwaitingOrderCard key={o.id} order={o} />)
                : orders.map((o) => <ReadOnlyOrderCard key={o.id} order={o} />)}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
