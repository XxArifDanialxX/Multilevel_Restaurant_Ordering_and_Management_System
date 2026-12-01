UPDATE menu_items
SET name = 'Chicken Chop'
WHERE name = 'Potongan Ayam Rangup'
  AND sub_category = 'western'
  AND sort_order = 18
  AND category_id = (SELECT id FROM categories WHERE slug = 'food')
  AND (seed_key = 'Potongan Ayam Rangup' OR seed_key IS NULL);
