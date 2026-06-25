-- Adds SLA control and knowledge base entities to an existing Help Desk database.
-- The script is idempotent and can be safely re-run on a training/demo stand.

ALTER TABLE tickets ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'other';
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'medium';
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS sla_due_at TIMESTAMP;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS client_name TEXT;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS viewed_at TIMESTAMP;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS appointment_at TIMESTAMP;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS price NUMERIC(10, 2);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS admin_note TEXT;

ALTER TABLE completed_tickets ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'other';
ALTER TABLE completed_tickets ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'medium';
ALTER TABLE completed_tickets ADD COLUMN IF NOT EXISTS sla_due_at TIMESTAMP;
ALTER TABLE completed_tickets ADD COLUMN IF NOT EXISTS client_name TEXT;
ALTER TABLE completed_tickets ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE completed_tickets ADD COLUMN IF NOT EXISTS sla_met BOOLEAN;
ALTER TABLE completed_tickets ADD COLUMN IF NOT EXISTS viewed_at TIMESTAMP;
ALTER TABLE completed_tickets ADD COLUMN IF NOT EXISTS appointment_at TIMESTAMP;
ALTER TABLE completed_tickets ADD COLUMN IF NOT EXISTS price NUMERIC(10, 2);
ALTER TABLE completed_tickets ADD COLUMN IF NOT EXISTS admin_note TEXT;
ALTER TABLE admins ADD COLUMN IF NOT EXISTS nickname VARCHAR(120);
ALTER TABLE directordev ADD COLUMN IF NOT EXISTS nickname VARCHAR(120);
ALTER TABLE user_sessions ADD COLUMN IF NOT EXISTS nickname VARCHAR(120);

CREATE TABLE IF NOT EXISTS knowledge_articles (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL DEFAULT 'general',
    content TEXT NOT NULL,
    is_published BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tickets_priority ON tickets(priority);
CREATE INDEX IF NOT EXISTS idx_tickets_category ON tickets(category);
CREATE INDEX IF NOT EXISTS idx_tickets_sla_due_at ON tickets(sla_due_at);
CREATE INDEX IF NOT EXISTS idx_tickets_viewed_at ON tickets(viewed_at);
CREATE INDEX IF NOT EXISTS idx_tickets_appointment_at ON tickets(appointment_at);
CREATE INDEX IF NOT EXISTS idx_completed_tickets_sla_met ON completed_tickets(sla_met);
CREATE INDEX IF NOT EXISTS idx_knowledge_articles_category ON knowledge_articles(category);
CREATE INDEX IF NOT EXISTS idx_knowledge_articles_is_published ON knowledge_articles(is_published);
CREATE INDEX IF NOT EXISTS idx_knowledge_articles_created_at ON knowledge_articles(created_at DESC);
