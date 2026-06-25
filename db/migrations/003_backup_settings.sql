CREATE TABLE IF NOT EXISTS backup_settings (
    id INTEGER PRIMARY KEY DEFAULT 1,
    enabled BOOLEAN NOT NULL DEFAULT FALSE,
    interval_minutes INTEGER NOT NULL DEFAULT 1440,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT backup_settings_singleton CHECK (id = 1)
);

INSERT INTO backup_settings (id, enabled, interval_minutes)
VALUES (1, FALSE, 1440)
ON CONFLICT (id) DO NOTHING;
