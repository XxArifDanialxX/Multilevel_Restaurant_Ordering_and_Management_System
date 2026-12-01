# Staff pages — kitchen and cashier

Source: `app/dayana_kitchen_dashboard_v3.html`. This page override applies to
`/kitchen`, `/cashier`, and their PIN login pages. The customer menu stays warm paper.

- Static dark palette scoped under `.staff-ui`: background `#101817`, card
  `#1b2523`, raised surface `#202c29`, border `#34413d`, text `#f6f5ef`,
  orange `#ffab69`, mint `#9cdab4`, cream selected filter `#f5f1e8`.
- Plus Jakarta Sans, bold tight headings, compact uppercase eyebrows, rounded
  tickets, 2-up summary tiles on narrow screens and up to 3 ticket columns.
- Kitchen ticket hierarchy: order identity and status, table/takeaway and timer,
  dish lines with Done/Undo, customer note, then progress and Complete action.
- Cashier uses the same shell and ticket vocabulary. Payment modal remains a
  two-step confirmation; kitchen completion remains confirmed in a dark panel
  matching the kitchen cards. Staff copy is English.
- Controls have at least 44 px hit areas. Semantic status chips combine text and
  color. Use existing API transitions; the source HTML's demo behavior is excluded.
