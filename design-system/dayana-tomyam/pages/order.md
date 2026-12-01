# Customer order status page

Source: the approved mobile menu design in `design-source/menu-design-mobile-bm.html`.
The order page reuses the menu header, warm paper background, green photo hero,
yellow status accent, white rounded cards, red prices, and Plus Jakarta Sans.

- Checkout goes straight to `/order/[id]` after a successful server response.
- Use Malay copy throughout. Lead with the action the customer needs now,
  especially paying at the counter while `pending_payment`.
- Show the four existing statuses as a compact progress tracker. Keep server
  polling and preserve the item list, customer note, total, and return link.
- Use the order's table/takeaway data for the header so a direct visit is correct.
- Keep item photos local through `MenuImage`, with its existing fallback.
- At narrow widths, keep the hero text clear of the photo and let item names wrap.
