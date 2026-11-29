DROP TABLE IF EXISTS telegram_bot_sponsor_deliveries;
ALTER TABLE telegram_bot_sponsors DROP COLUMN IF EXISTS next_scheduled_at;
