# PROJECT_CONTEXT.md — Dayana Tomyam Business Context

## 1. Business Background

**Dayana Tomyam** is a Malaysian tomyam restaurant. Diners scan a **QR code** at their table (or at the counter for takeaway) and order from their phones. The restaurant operates a **pay-at-counter** model: customers order first and **pay immediately at the counter before their food is prepared** — they do not pay after finishing their meal.

The system connects three roles in one continuous pipeline:

```
┌────────────┐   order    ┌──────────────┐  "Paid"   ┌──────────────────┐  complete  ┌──────────┐
│  Customer  │ ─────────▶ │    Cashier   │ ────────▶ │  Kitchen (KDS)   │ ─────────▶ │ Finished │
│ (QR / web) │            │  Dashboard   │           │                  │            │          │
└────────────┘            └──────────────┘           └──────────────────┘            └──────────┘
  status: —                status: pending_payment     status: paid →                 status:
  (submits as               → paid (on "Paid")         kitchen_processing →           completed
   pending_payment)                                       completed
```

## 2. Roles & Interfaces

### 2.1 Customer (mobile web, no login)

1. **Entry:** scans QR → opens `https://<host>/?table=5` (per-table QR) or plain URL.
2. **Table gate:** first visit asks for **Table Number** (grid 1–20) or **Takeaway**. Stored in `localStorage`; `?table=` prefills and locks the choice.
3. **Menu browsing:** sticky tabs — **Food · Drinks · Desserts** — with cards (name, description, RM price, qty stepper).
4. **Cart & checkout:** bottom-sheet cart shows line items and total; **"Order Now"** submits.
5. **Payment:** the confirmation screen immediately instructs **"Please pay at the counter"** with the amount. The order is `pending_payment`. The screen polls and updates when the cashier confirms.

> The customer never pays in-app. Physical cash/QR payment at the counter is settled by the cashier.

### 2.2 Cashier Dashboard (`/cashier`, PIN login)

- **Awaiting Payment** (default tab): every `pending_payment` order with items, table/takeaway badge, total, elapsed time, and a **Paid** button (two-tap confirm to avoid mis-taps).
- On **Paid**: cashier has verified the physical money → status becomes **`paid`** → the order is transmitted to the kitchen.
- **In Kitchen** tab: `paid` / `kitchen_processing` orders (read-only watch list).
- **Completed Today** tab: `completed` history.

### 2.3 Kitchen Display System (`/kitchen`, PIN login)

- Receives orders **only after** the cashier clicks **Paid** (queries `status IN ('paid','kitchen_processing')`).
- Cards show **TABLE n** or **TAKEAWAY**, order number, elapsed badge (amber > 10 min, red > 20 min), and the item list.
- Kitchen staff tap **Done** per item as it is prepared (with **Undo** for mistakes).
- The **first** item marked done flips the order to **`kitchen_processing`**.
- When **all** items are done, **Order Completed** becomes enabled → status **`completed`**, `completed_at` stamped.

## 3. Order Status Lifecycle (authoritative)

```
pending_payment ──(cashier: "Paid")──▶ paid
paid ──(kitchen: FIRST item "Done")──▶ kitchen_processing
kitchen_processing ──(kitchen: "Order Completed", all items done)──▶ completed
```

| Status | Meaning | Who advances it |
|---|---|---|
| `pending_payment` | Order submitted; customer is on the way to / at the counter paying | — (created by customer) |
| `paid` | Money verified; order visible on KDS but untouched by kitchen | Cashier |
| `kitchen_processing` | Kitchen has started preparing (first item done) | Kitchen (implicit) |
| `completed` | All items prepared and order closed | Kitchen (explicit button) |

**Why `paid → kitchen_processing` on the first kitchen action (not at payment):**
- Keeps `paid` observable — it means *"paid, waiting on the kitchen"*; flipping at payment would make the state last ~0 ms and dead-code the enum value.
- **No write-on-read:** KDS list GETs are pure reads (safe to retry under polling).
- Produces a measurable signal: kitchen latency = `paid_at → first done_at`.

**Race safety:** every transition is `UPDATE … WHERE id=$1 AND status=<expected> RETURNING *`. Zero rows → HTTP 409. Double-clicks, repeated polls, and two staff tapping simultaneously cannot corrupt state.

## 4. Operational Rules

- **Menu edits never rewrite history:** `order_items` stores `name_snapshot` and `unit_price_cents` at order time.
- **Takeaway vs dine-in:** XOR constraint — takeaway ⇔ `table_id IS NULL`; dine-in ⇔ table present. Impossible to have both or neither.
- **Totals are server-computed:** the API looks up current menu prices; a tampered client price is ignored.
- **Realtime = polling:** cashier awaits new orders every 3 s; KDS every 4 s; customer confirmation every 4 s; hidden tabs stop polling.
- **Staff auth:** shared PINs per person (bcrypt), role-bound sessions (`cashier` cannot open `/kitchen` and vice versa). Customers never log in.
- **Money:** integer cents (RM 12.90 → `1290`), formatted only as `RM 12.90`.

## 5. Demo Data (seeded)

- 20 dining tables · 3 categories · ~26 menu items (tomyam variants, local mains, Malaysian drinks & desserts) · 4 staff (PINs in README §3.6).
