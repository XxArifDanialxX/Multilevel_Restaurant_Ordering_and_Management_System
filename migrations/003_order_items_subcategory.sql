-- Snapshot the menu sub-category on each order line so admin reports
-- (Prestasi Menu) can group by sub-category ("Tomyam & Sup", "Ayam", …)
-- instead of the main category, and stay correct if the menu changes later.
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS sub_category_snapshot text;

CREATE INDEX IF NOT EXISTS idx_order_items_subcategory_snapshot
  ON order_items (sub_category_snapshot);

-- Backfill existing lines from their menu item (orphaned lines stay NULL
-- and continue to display as "Tidak diketahui").
UPDATE order_items oi
SET sub_category_snapshot = m.sub_category
FROM menu_items m
WHERE oi.menu_item_id = m.id
  AND oi.sub_category_snapshot IS NULL;
