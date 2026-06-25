CREATE TABLE IF NOT EXISTS reviews (
    id SERIAL PRIMARY KEY,
    author_name VARCHAR(120) NOT NULL,
    service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
    service_name VARCHAR(160),
    text TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    photo_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    moderated_at TIMESTAMP,
    moderated_by INTEGER REFERENCES directordev(id) ON DELETE SET NULL,
    CONSTRAINT reviews_status_check CHECK (status IN ('pending', 'approved', 'rejected'))
);

CREATE INDEX IF NOT EXISTS idx_reviews_status_created_at
ON reviews (status, created_at DESC);
