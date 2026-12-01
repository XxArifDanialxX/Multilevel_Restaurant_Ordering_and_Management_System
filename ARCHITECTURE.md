# ARCHITECTURE.md — Dayana Tomyam Technical Blueprint

## 1. High-Level Architecture

```
                    ┌─────────────────────────────────────────────────┐
   Customer phone   │              Next.js 16 (App Router)            │
   (QR / browser) ──┼─ app/(customer)/*     Server + Client Components│
                    │─ app/cashier/*        PIN login + dashboard     │
   Cashier tablet ──┼─ app/kitchen/*        PIN login + KDS           │
   Kitchen screen ──┼─ app/api/*            Route Handlers (REST)     │
                    │  lib/{db,auth,validation} · SWR polling hooks   │
                    └───────────────┬─────────────────────────────────┘
                                    │ drizzle-orm / pg Pool (TCP 5432)
                                    ▼
                          ┌──────────────────┐
                          │   PostgreSQL 17  │
                          │  tables, categories, menu_items,
                          │  staff, orders, order_items
                          └──────────────────┘
```

- **Realtime:** client-side **polling** (SWR `refreshInterval`): cashier 3 s, KDS 4 s, customer confirmation 4 s. No SSE/WebSocket.
- **Auth:** `proxy.ts` (Next 16 middleware successor) guards `/cashier` and `/kitchen` pages via JWT cookie; every staff API handler re-checks with `requireRole()`.
- **Money:** integer cents everywhere; server-side total computation.

## 2. Folder Structure

```
DayanaTomyam/
├── README.md                  # setup + PostgreSQL management guide
├── CLAUDE.md / AGENTS.md      # AI guardrails (identical twins)
├── PROJECT_CONTEXT.md         # business flows & status lifecycle
├── ARCHITECTURE.md            # this file
├── TASKS.md                   # phase roadmap (checkboxes)
├── .env.local                 # DATABASE_URL, SESSION_SECRET (git-ignored)
├── drizzle.config.ts          # drizzle-kit config (loads .env.local via dotenv)
├── proxy.ts                   # Next 16 route guard for /cashier, /kitchen
├── next.config.ts             # serverExternalPackages: ['pg']
├── package.json · tsconfig.json · eslint.config.mjs
│
├── app/
│   ├── layout.tsx             # root <html>/<body>, metadata, fonts
│   ├── globals.css            # @import "tailwindcss"; + @theme tokens (Tailwind v4)
│   ├── page.tsx               # customer entry (route to /menu with table context)
│   ├── (customer)/
│   │   ├── layout.tsx         # CartProvider + mobile shell + BottomNav
│   │   ├── menu/page.tsx      # TableGate + tabs + menu grid + cart sheet
│   │   └── order/[id]/page.tsx# "Pay at the counter" + status polling
│   ├── cashier/
│   │   ├── login/page.tsx     # numeric PIN pad
│   │   └── page.tsx           # dashboard (Awaiting / In Kitchen / Completed)
│   ├── kitchen/
│   │   ├── login/page.tsx
│   │   └── page.tsx           # KDS board
│   └── api/
│       ├── auth/login/route.ts        # POST  — PIN → JWT cookie
│       ├── auth/logout/route.ts       # POST  — clear cookie
│       ├── auth/me/route.ts           # GET   — session info
│       ├── menu/route.ts              # GET   — categories + items
│       └── orders/
│           ├── route.ts               # GET (list ?status=) · POST (create)
│           └── [id]/
│               ├── route.ts           # GET single (confirmation polling)
│               ├── pay/route.ts       # PATCH — cashier marks paid
│               ├── complete/route.ts  # PATCH — kitchen completes order
│               └── items/[itemId]/
│                   ├── done/route.ts  # PATCH — mark item done (+ promote status)
│                   └── undo/route.ts  # PATCH — revert item to pending
│
├── components/
│   ├── ui/                    # Button, Badge, Card, Tabs, Sheet primitives
│   ├── shared/                # RoleHeader, Spinner, ErrorState
│   ├── customer/              # TableGate, MenuTabs, MenuItemCard, MenuGrid,
│   │                          # CartSheet, OrderNowButton, BottomNav, OrderStatusCard
│   ├── cashier/               # CashierTabs, AwaitingOrderCard, PayButton,
│   │                          # OrdersTable (desktop) / OrdersStack (mobile)
│   └── kitchen/               # KitchenBoard, KitchenOrderCard, ItemRow,
│                              # ElapsedBadge, CompleteOrderButton, KitchenSummaryBar
│
├── lib/
│   ├── db.ts                  # HMR-safe pg Pool + drizzle (globalThis singleton)
│   ├── auth.ts                # signSession, getSession, requireRole
│   ├── validation.ts          # all Zod schemas + parseBody helper
│   ├── utils.ts               # formatRM, timeAgo, cn
│   ├── constants.ts           # ORDER_STATUSES, ROLES, POLL_INTERVALS
│   └── hooks/
│       ├── use-orders.ts      # SWR list hook (cashier & KDS)
│       └── use-order.ts       # SWR single-order hook (confirmation)
│
├── db/
│   ├── schema.ts              # all Drizzle table/enum definitions
│   └── seed.ts                # inserts missing tables, categories, menu
└── .mimocode/                 # pre-existing tooling dir — DO NOT TOUCH
```

## 3. PostgreSQL Schema

### 3.1 Entity-relationship overview

```
tables 1──∞ orders ∞──1 tables (nullable)
categories 1──∞ menu_items
orders 1──∞ order_items ∞──0 menu_items (SET NULL)
staff (role: cashier | kitchen)
```

### 3.2 DDL (authoritative)

```sql
-- Enums
CREATE TYPE order_status AS ENUM ('pending_payment','paid','kitchen_processing','completed');
CREATE TYPE staff_role   AS ENUM ('cashier','kitchen');
CREATE TYPE item_status  AS ENUM ('pending','done');

-- Dine-in tables
CREATE TABLE tables (
  id            SERIAL PRIMARY KEY,
  table_number  INT NOT NULL UNIQUE CHECK (table_number BETWEEN 1 AND 999),
  is_active     BOOLEAN NOT NULL DEFAULT true
);

-- Menu categories: Food / Drinks / Desserts
CREATE TABLE categories (
  id          SERIAL PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE,      -- 'food' | 'drinks' | 'desserts'
  name        TEXT NOT NULL,
  sort_order  INT NOT NULL DEFAULT 0
);

-- Menu items
CREATE TABLE menu_items (
  id            SERIAL PRIMARY KEY,
  category_id   INT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  name          TEXT NOT NULL,
  description   TEXT,
  price_cents   INT NOT NULL CHECK (price_cents > 0),
  is_available  BOOLEAN NOT NULL DEFAULT true,
  sort_order    INT NOT NULL DEFAULT 0
);
CREATE INDEX idx_menu_items_category ON menu_items(category_id);

-- Staff (shared-PIN login; role scopes the dashboard)
CREATE TABLE staff (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  role        staff_role NOT NULL,
  pin_hash    TEXT NOT NULL,             -- bcrypt, cost 10
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Orders (takeaway vs table enforced by XOR CHECK)
CREATE TABLE orders (
  id            SERIAL PRIMARY KEY,
  table_id      INT REFERENCES tables(id) ON DELETE SET NULL,
  is_takeaway   BOOLEAN NOT NULL DEFAULT false,
  status        order_status NOT NULL DEFAULT 'pending_payment',
  payment_method TEXT CHECK (payment_method IS NULL OR payment_method IN ('cash','qr')),
  customer_note  TEXT,
  total_cents   INT NOT NULL CHECK (total_cents >= 0),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at       TIMESTAMPTZ,
  completed_at  TIMESTAMPTZ,
  CONSTRAINT orders_source_check CHECK (
    (is_takeaway = true  AND table_id IS NULL) OR
    (is_takeaway = false AND table_id IS NOT NULL)
  )
);
CREATE INDEX idx_orders_status_created ON orders(status, created_at DESC);
CREATE INDEX idx_orders_created ON orders(created_at DESC);

-- Order line items (name/price snapshotted at order time)
CREATE TABLE order_items (
  id                SERIAL PRIMARY KEY,
  order_id          INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id      INT REFERENCES menu_items(id) ON DELETE SET NULL,
  name_snapshot     TEXT NOT NULL,
  unit_price_cents  INT NOT NULL CHECK (unit_price_cents > 0),
  quantity          INT NOT NULL CHECK (quantity > 0),
  item_status       item_status NOT NULL DEFAULT 'pending',
  done_at           TIMESTAMPTZ
);
CREATE INDEX idx_order_items_order ON order_items(order_id);
```

The Drizzle equivalent lives in `db/schema.ts`; `npm run db:push` applies it.

### 3.3 Status machine

```
pending_payment ──PATCH /api/orders/[id]/pay (cashier)──▶ paid
paid ──PATCH .../items/[itemId]/done, FIRST item (kitchen)──▶ kitchen_processing
kitchen_processing ──PATCH /api/orders/[id]/complete (kitchen, all items done)──▶ completed
```

All transitions: `UPDATE ... WHERE status = <expected> RETURNING *`; 0 rows → **409**.

### 3.4 Money convention

`price_cents` / `total_cents` / `unit_price_cents` are **integer cents** (RM 12.90 → `1290`). Display only via `formatRM(cents)`.

## 4. API Surface

| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/api/auth/login` | public | `{pin, role}` → bcrypt → JWT cookie `dayana_session` (12 h) |
| POST | `/api/auth/logout` | session | clears cookie |
| GET | `/api/auth/me` | session | `{id, name, role}` |
| GET | `/api/menu` | public | categories + available items, `no-store` |
| POST | `/api/orders` | public | creates `pending_payment` order; server computes total; 422 if items missing/unavailable |
| GET | `/api/orders?status=a,b` | cashier\|kitchen | orders + items, oldest first |
| GET | `/api/orders/[id]` | public | single order (confirmation polling) |
| PATCH | `/api/orders/[id]/pay` | cashier | pending_payment → paid |
| PATCH | `/api/orders/[id]/items/[itemId]/done` | kitchen | item done; promotes paid → kitchen_processing |
| PATCH | `/api/orders/[id]/items/[itemId]/undo` | kitchen | item done → pending |
| PATCH | `/api/orders/[id]/complete` | kitchen | requires all items done → completed |

Conventions: Zod-validated bodies → 400 `{error, issues}`; missing session → 401; wrong role → 409/403 as appropriate; invalid transition → 409; unexpected → 500 `{error}`.

## 5. Auth Architecture

1. **Login** (`/cashier/login`, `/kitchen/login`): numeric PIN pad → `POST /api/auth/login {pin, role}` → fetch active `staff` of that role → `bcrypt.compare` → `jose` SignJWT `{staffId, name, role}` (HS256, `SESSION_SECRET`, 12 h) → `Set-Cookie: dayana_session; HttpOnly; SameSite=Lax; Path=/` (`Secure` in production).
2. **Page guard** — `proxy.ts` (Next 16; **not** `middleware.ts`): verifies JWT only (no DB import → edge-safe). No/invalid session on `/cashier|/kitchen` → redirect to matching `/login`; role mismatch → cross-redirect.
3. **API guard** — each staff handler calls `requireRole('cashier'|'kitchen')` → 401/403. Defense in depth.
4. **Customer flow:** no auth at all.

## 6. Realtime (Polling) Design

```ts
// lib/hooks/use-orders.ts
useSWR(`/api/orders?status=${statuses.join(',')}`, fetcher, {
  refreshInterval: intervalMs,        // 3000 cashier · 4000 kitchen · 5000 history tabs
  refreshWhenHidden: false,
  keepPreviousData: true,
  dedupingInterval: 1000,
});
```

Mutations (pay/done/complete) call `mutate()` immediately, then the next poll reconciles. List endpoint issues **two** queries max (orders + `WHERE order_id = ANY(...)`) — no N+1. Indexed by `(status, created_at DESC)`.

## 7. Design System (mobile-first, mandatory)

| Rule | Implementation |
|---|---|
| Touch targets ≥ 44 px | `min-h-[44px]`, `p-3` / `py-3` on every button/input |
| Responsive type | `text-sm md:text-base lg:text-lg` |
| Flexible grids | `grid-cols-1 md:grid-cols-2 lg:grid-cols-3` |
| Dense tables | stacked cards < 640 px; `overflow-x-auto` ≥ tablet |
| Navigation | customer bottom-nav; staff header w/ mobile menu |
| Breakpoints | base <640 · `md` 768 · `lg` 1024 · `xl` 1280 |
| Theme | `app/globals.css` `@theme` (`--color-brand-*` tomyam red/orange) — Tailwind **v4**, no `tailwind.config.js` |

## 8. Key Implementation Notes

- **`lib/db.ts`** — HMR-safe pool: `globalThis.__pgPool ?? new Pool({connectionString: process.env.DATABASE_URL, max: 10})`; `next.config.ts` sets `serverExternalPackages: ['pg']`.
- **`drizzle.config.ts`** — `dotenv.config({path: '.env.local'})` (drizzle-kit does not auto-load `.env.local`).
- **Seed** — `npm run db:seed` (`node --env-file=.env.local --import tsx db/seed.ts`): preserves orders and staff, inserts missing tables/menu rows, and fills missing menu image paths. Owner additions use additive `npm run db:migrate`.
- **Next 16** — route `params` are Promises (`await params`); Turbopack default; React 19.
