/** Shared constants — order lifecycle, roles, polling intervals. */

export const ORDER_STATUSES = [
  "pending_payment",
  "paid",
  "kitchen_processing",
  "completed",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STAFF_ROLES = ["cashier", "kitchen"] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];

export const SESSION_COOKIE = "dayana_session";

export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12; // 12 hours

export const POLL_INTERVALS = {
  cashierAwaitingMs: 3000,
  cashierHistoryMs: 5000,
  kitchenMs: 4000,
  customerConfirmationMs: 4000,
} as const;
