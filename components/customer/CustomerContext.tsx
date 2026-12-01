"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  clearDiningStore,
  getDining,
  getServerDining,
  setDiningStore,
  subscribeDining,
  type DiningChoice,
} from "@/lib/dining-store";
import type { MenuCategoryItem } from "@/lib/hooks/use-menu";

/* ── Types ─────────────────────────────────────────────── */

export type CartLine = {
  menuItemId: number;
  name: string;
  priceCents: number;
  imageUrl?: string | null;
  quantity: number;
};

export type { DiningChoice };

type CustomerContextValue = {
  /** true once the client has hydrated (localStorage-backed dining is live). */
  hydrated: boolean;
  dining: DiningChoice | null;
  setDining: (choice: DiningChoice) => void;
  clearDining: () => void;

  lines: CartLine[];
  addItem: (item: Omit<CartLine, "quantity">) => void;
  setQuantity: (menuItemId: number, quantity: number) => void;
  removeItem: (menuItemId: number) => void;
  clearCart: () => void;
  syncCart: (items: MenuCategoryItem[]) => void;
  quantityOf: (menuItemId: number) => number;
  itemCount: number;
  totalCents: number;

  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;

  /** Transient add-to-cart toast message (auto-clears). */
  toast: string | null;
  showToast: (message: string) => void;
};

const CustomerContext = createContext<CustomerContextValue | null>(null);

/* ── Provider ──────────────────────────────────────────── */

export function CustomerProvider({ children }: { children: ReactNode }) {
  // localStorage dining via external store (SSR-safe, no setState-in-effect)
  const dining = useSyncExternalStore(
    subscribeDining,
    getDining,
    getServerDining,
  );
  // Client-only signals: server renders false → client first paint false →
  // flips true after hydration, so gate screens don't flash server HTML.
  const hydrated = useSyncExternalStore(
    subscribeDining,
    () => true,
    () => false,
  );

  const [lines, setLines] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 1800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const setDining = useCallback((choice: DiningChoice) => {
    setDiningStore(choice);
  }, []);

  const clearDining = useCallback(() => {
    clearDiningStore();
  }, []);

  const addItem = useCallback((item: Omit<CartLine, "quantity">) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.menuItemId === item.menuItemId);
      if (existing) {
        return prev.map((l) =>
          l.menuItemId === item.menuItemId
            ? { ...l, quantity: Math.min(50, l.quantity + 1) }
            : l,
        );
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  }, []);

  const setQuantity = useCallback((menuItemId: number, quantity: number) => {
    setLines((prev) => {
      if (quantity <= 0) return prev.filter((l) => l.menuItemId !== menuItemId);
      return prev.map((l) =>
        l.menuItemId === menuItemId
          ? { ...l, quantity: Math.min(50, quantity) }
          : l,
      );
    });
  }, []);

  const removeItem = useCallback((menuItemId: number) => {
    setLines((prev) => prev.filter((l) => l.menuItemId !== menuItemId));
  }, []);

  const clearCart = useCallback(() => setLines([]), []);

  const syncCart = useCallback((items: MenuCategoryItem[]) => {
    const current = new Map(items.map((item) => [item.id, item]));
    setLines((previous) => {
      const next = previous.flatMap((line) => {
        const item = current.get(line.menuItemId);
        if (!item) return [];
        return [{
          ...line,
          name: item.name,
          priceCents: item.priceCents,
          imageUrl: item.imageUrl,
        }];
      });
      return next.length === previous.length && next.every((line, index) =>
        line.name === previous[index].name &&
        line.priceCents === previous[index].priceCents &&
        line.imageUrl === previous[index].imageUrl
      ) ? previous : next;
    });
  }, []);

  const quantityOf = useCallback(
    (menuItemId: number) =>
      lines.find((l) => l.menuItemId === menuItemId)?.quantity ?? 0,
    [lines],
  );

  const itemCount = useMemo(
    () => lines.reduce((sum, l) => sum + l.quantity, 0),
    [lines],
  );

  const totalCents = useMemo(
    () => lines.reduce((sum, l) => sum + l.priceCents * l.quantity, 0),
    [lines],
  );

  const value: CustomerContextValue = {
    hydrated,
    dining,
    setDining,
    clearDining,
    lines,
    addItem,
    setQuantity,
    removeItem,
    clearCart,
    syncCart,
    quantityOf,
    itemCount,
    totalCents,
    cartOpen,
    setCartOpen,
    toast,
    showToast,
  };

  return (
    <CustomerContext.Provider value={value}>
      {children}
    </CustomerContext.Provider>
  );
}

/** Access cart + dining state. Must be used under CustomerProvider. */
export function useCustomer(): CustomerContextValue {
  const ctx = useContext(CustomerContext);
  if (!ctx) throw new Error("useCustomer must be used within CustomerProvider");
  return ctx;
}
