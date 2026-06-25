CREATE TABLE IF NOT EXISTS category_priority_settings (
    category TEXT PRIMARY KEY,
    priority TEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO category_priority_settings (category, priority)
VALUES
    ('access', 'high'),
    ('software', 'medium'),
    ('hardware', 'medium'),
    ('network', 'high'),
    ('services', 'medium'),
    ('other', 'low')
ON CONFLICT (category) DO NOTHING;
