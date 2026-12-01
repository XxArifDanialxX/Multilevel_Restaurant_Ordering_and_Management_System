import { isNull, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  primaryKey,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/* ── Enums ─────────────────────────────────────────────── */

export const orderStatusEnum = pgEnum("order_status", [
  "pending_payment",
  "paid",
  "kitchen_processing",
  "completed",
]);

export const staffRoleEnum = pgEnum("staff_role", ["cashier", "kitchen"]);

export const itemStatusEnum = pgEnum("item_status", ["pending", "done"]);

/* ── Dine-in tables ────────────────────────────────────── */

export const tables = pgTable(
  "tables",
  {
    id: serial("id").primaryKey(),
    tableNumber: integer("table_number").notNull(),
    isActive: boolean("is_active").notNull().default(true),
  },
  (t) => [
    uniqueIndex("tables_table_number_key").on(t.tableNumber),
    check("tables_number_range", sql`table_number BETWEEN 1 AND 999`),
  ],
);

/* ── Menu categories (Food / Drinks / Desserts) ─────────── */

export const categories = pgTable(
  "categories",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [uniqueIndex("categories_slug_key").on(t.slug)],
);

/* ── Menu items ────────────────────────────────────────── */

export const menuItems = pgTable(
  "menu_items",
  {
    id: serial("id").primaryKey(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    description: text("description"),
    priceCents: integer("price_cents").notNull(),
    imageUrl: text("image_url"),
    subCategory: text("sub_category"),
    isAvailable: boolean("is_available").notNull().default(true),
    isRunningLow: boolean("is_running_low").notNull().default(false),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    seedKey: text("seed_key"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [
    index("idx_menu_items_category").on(t.categoryId),
    uniqueIndex("menu_items_seed_key_unique").on(t.seedKey).where(sql`seed_key IS NOT NULL`),
    index("menu_items_active_category_idx").on(t.categoryId, t.sortOrder).where(sql`archived_at IS NULL`),
    check("menu_items_price_positive", sql`price_cents > 0`),
  ],
);

/* ── Staff (shared-PIN login) ──────────────────────────── */

export const staff = pgTable(
  "staff",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    role: staffRoleEnum("role"),
    pinHash: text("pin_hash"),
    staffCode: text("staff_code"),
    jobTitle: text("job_title"),
    phone: text("phone"),
    sessionVersion: integer("session_version").notNull().default(1),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("staff_code_key").on(t.staffCode)],
);

export const owners = pgTable("owners", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  sessionVersion: integer("session_version").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const staffPermissions = pgTable("staff_permissions", {
  staffId: integer("staff_id").notNull().references(() => staff.id),
  system: staffRoleEnum("system").notNull(),
  pinHash: text("pin_hash"),
  sessionVersion: integer("session_version").notNull().default(1),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  approvedBy: integer("approved_by").references(() => owners.id),
}, (t) => [primaryKey({ columns: [t.staffId, t.system] })]);

export const authAttempts = pgTable("auth_attempts", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
});

export const activity = pgTable("activity", {
  id: serial("id").primaryKey(),
  actorType: text("actor_type").notNull(),
  actorId: integer("actor_id"),
  action: text("action").notNull(),
  entityType: text("entity_type"),
  entityId: integer("entity_id"),
  detail: text("detail"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("activity_created_idx").on(t.createdAt)]);

export const expenseCategories = pgTable("expense_categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
});

export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  expenseDate: text("expense_date").notNull(),
  categoryId: integer("category_id").notNull().references(() => expenseCategories.id),
  description: text("description").notNull(),
  amountCents: integer("amount_cents").notNull(),
  paymentMethod: text("payment_method").notNull(),
  notes: text("notes"),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("expenses_date_idx").on(t.expenseDate), check("expenses_amount_positive", sql`amount_cents > 0`)]);

export const cashierShifts = pgTable("cashier_shifts", {
  id: serial("id").primaryKey(),
  staffId: integer("staff_id").notNull().references(() => staff.id),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  openingCents: integer("opening_cents").notNull(),
  countedCents: integer("counted_cents"),
}, (t) => [uniqueIndex("cashier_one_open_shift").on(t.staffId).where(isNull(t.endedAt))]);

export const cashAdjustments = pgTable("cash_adjustments", {
  id: serial("id").primaryKey(),
  shiftId: integer("shift_id").notNull().references(() => cashierShifts.id),
  kind: text("kind").notNull(),
  amountCents: integer("amount_cents").notNull(),
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ── Orders ────────────────────────────────────────────── */

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    tableId: integer("table_id").references(() => tables.id, {
      onDelete: "set null",
    }),
    isTakeaway: boolean("is_takeaway").notNull().default(false),
    status: orderStatusEnum("status")
      .notNull()
      .default("pending_payment"),
    paymentMethod: text("payment_method"),
    paidByStaffId: integer("paid_by_staff_id").references(() => staff.id),
    cashierShiftId: integer("cashier_shift_id").references(() => cashierShifts.id),
    customerNote: text("customer_note"),
    totalCents: integer("total_cents").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    index("idx_orders_status_created").on(t.status, t.createdAt),
    index("idx_orders_created").on(t.createdAt),
    index("idx_orders_paid_at").on(t.paidAt),
    check("orders_total_nonnegative", sql`total_cents >= 0`),
    check(
      "orders_payment_method_check",
      sql`payment_method IS NULL OR payment_method IN ('cash', 'qr')`,
    ),
    // XOR: takeaway ⇔ no table · dine-in ⇔ table present
    check(
      "orders_source_check",
      sql`((is_takeaway = true AND table_id IS NULL) OR (is_takeaway = false AND table_id IS NOT NULL))`,
    ),
  ],
);

/* ── Order line items (name/price snapshotted) ─────────── */

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    menuItemId: integer("menu_item_id").references(() => menuItems.id, {
      onDelete: "set null",
    }),
    categoryIdSnapshot: integer("category_id_snapshot"),
    subCategorySnapshot: text("sub_category_snapshot"),
    nameSnapshot: text("name_snapshot").notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    quantity: integer("quantity").notNull(),
    itemStatus: itemStatusEnum("item_status").notNull().default("pending"),
    doneAt: timestamp("done_at", { withTimezone: true }),
  },
  (t) => [
    index("idx_order_items_order").on(t.orderId),
    index("idx_order_items_category_snapshot").on(t.categoryIdSnapshot),
    index("idx_order_items_subcategory_snapshot").on(t.subCategorySnapshot),
    check("order_items_price_positive", sql`unit_price_cents > 0`),
    check("order_items_quantity_positive", sql`quantity > 0`),
  ],
);

/* ── Inferred row types ────────────────────────────────── */

export type Table = typeof tables.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type MenuItem = typeof menuItems.$inferSelect;
export type Staff = typeof staff.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type OrderStatus = (typeof orderStatusEnum.enumValues)[number];
export type StaffRole = (typeof staffRoleEnum.enumValues)[number];
export type ItemStatus = (typeof itemStatusEnum.enumValues)[number];
