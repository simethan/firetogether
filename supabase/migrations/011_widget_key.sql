-- ============================================
-- FireTogether - Home Screen widget key
-- A per-user, read-only secret used in the widget URL
-- (/api/widget/summary/<widget_key>). Separate from shortcut_token so it can
-- only read the monthly summary, and can be regenerated or turned off alone.
-- ============================================

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS widget_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_widget_key ON users(widget_key);
