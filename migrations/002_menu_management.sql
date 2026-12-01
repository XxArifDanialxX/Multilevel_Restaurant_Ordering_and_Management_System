ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS archived_at timestamptz;
ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS seed_key text;
CREATE UNIQUE INDEX IF NOT EXISTS menu_items_seed_key_unique ON menu_items(seed_key) WHERE seed_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS menu_items_active_category_idx ON menu_items(category_id, sort_order) WHERE archived_at IS NULL;
