# Owner dashboard override

The visual source for `/admin` and `/admin/login` is `app/code (4).html`. Its static sample records and interactions are design references only. The owner implementation reads the existing PostgreSQL database and keeps customer and staff themes outside the `.owner-ui` scope.

## Visual system

- Canvas: warm charcoal `#0c0a08` with restrained orange and sage radial light, plus low-opacity noise.
- Type: Fraunces for headings; kitchen-matched DM Sans for currency and numeric values; Plus Jakarta Sans for navigation, body, forms, and tables. Jakarta and DM Sans are local. The Fraunces stylesheet is scoped to `app/admin/layout.tsx` because the build environment cannot fetch Google Fonts for `next/font/google`. Georgia is its offline fallback.
- Ink: cream `#f7f2ea` and warm muted text `#b8ada0`.
- Accents: orange `#fb923c` to `#ea580c` for actions and sales, sage `#a3b18a` for success, gold `#fbbf24` for warnings, clay red `#e2634f` for destructive actions.
- Surfaces: translucent dark cards with subtle light borders, 18px blur, and opaque fallback when backdrop filters are unavailable. Forms, rows, dialogs, charts, and staff cards follow the same surface language.
- Sidebar: 262px dark glass navigation grouped into Operasi, Perniagaan, and Pengurusan; orange active state. The header is sticky. Small screens use one drawer rather than duplicate navigation.

## Data and behavior

- Overview shows today's business-day sales and operations, a 7/30-day trend preview, real category sales, created-order hours, paid top dishes, recent orders, and actionable attention counts.
- Sales holds historical analysis, comparison, calendar, hourly paid sales, and payment mix. Menu Performance holds detailed dish and category rankings.
- Orders display actual database IDs, payment and operational states separately, server pagination, and shareable detail links.
- Menu management reuses `menu_items`, the existing categories, and historical order snapshots. It offers add, edit, image upload, archive, restore, and only Available/Sold Out controls.
- Expenses, Cashier, Staff, and Activity retain their existing API actions and use the same dark owner surface and form styles.
- Every financial date uses the 06:00 `Asia/Kuala_Lumpur` business-day boundary. Monetary values remain integer cents until formatted with `formatRM()`. No profit calculation.
- Photos uploaded by the owner are served from `MENU_UPLOAD_DIR`; production must mount it on persistent storage. Existing `public/menu` photos stay in place.

## Responsive and accessibility rules

- Buttons and fields are at least 44px high. Mobile order and menu records use cards; wider screens use tables inside their own horizontal scroll region.
- Keep focus outlines visible, label icon-only controls, and avoid conveying status with color alone.
- Keep chart labels and empty states readable on 375px phones; prevent page-wide horizontal overflow at 820px and 1440px as well.
