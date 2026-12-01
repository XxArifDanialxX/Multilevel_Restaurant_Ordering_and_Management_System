"use client";

/**
 * Dining choice as a tiny external store backed by localStorage.
 * useSyncExternalStore keeps SSR/hydration consistent (server snapshot = null)
 * without setState-in-effect.
 */

export type DiningChoice =
  | { type: "table"; tableId: number; tableNumber: number }
  | { type: "takeaway" };

const STORAGE_KEY = "dayana.dining";

let current: DiningChoice | null = null;
let initialized = false;
const listeners = new Set<() => void>();

function readStorage(): DiningChoice | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DiningChoice;
    if (parsed?.type === "takeaway") return parsed;
    if (parsed?.type === "table" && typeof parsed.tableId === "number") {
      return parsed;
    }
  } catch {
    // corrupt storage — fall through to null
  }
  return null;
}

function ensureInit() {
  if (!initialized && typeof window !== "undefined") {
    current = readStorage();
    initialized = true;
  }
}

function emit() {
  listeners.forEach((listener) => listener());
}

/** Read current dining choice (client snapshot). */
export function getDining(): DiningChoice | null {
  ensureInit();
  return current;
}

/** Server snapshot — always null so SSR HTML matches first client render. */
export function getServerDining(): DiningChoice | null {
  return null;
}

/** Subscribe to dining changes (for useSyncExternalStore). */
export function subscribeDining(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Persist a new dining choice and notify subscribers. */
export function setDiningStore(choice: DiningChoice): void {
  ensureInit();
  current = choice;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(choice));
  } catch {
    // storage unavailable — in-memory only
  }
  emit();
}

/** Clear the dining choice (bottom-nav "change table"). */
export function clearDiningStore(): void {
  ensureInit();
  current = null;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  emit();
}
