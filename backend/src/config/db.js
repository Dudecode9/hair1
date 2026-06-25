import pkg from "pg";
import { logger } from "../utils/logger.js";
const { Pool } = pkg;

export const pool = new Pool({
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME,
});

pool.on("error", (error) => {
  logger.error("db.pool.error", {
    errorMessage: error.message,
    stack: process.env.NODE_ENV === "development" ? error.stack : null,
  });
});

export async function closePool() {
  await pool.end();
}

// Runtime safety net for demo stands with an existing PostgreSQL volume.
// The canonical database changes are documented in db/migrations/001_helpdesk_sla_knowledge.sql.
export async function ensureDatabaseSchema() {
  await pool.query(`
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
    CREATE TABLE IF NOT EXISTS services (
      id SERIAL PRIMARY KEY,
      name VARCHAR(160) NOT NULL,
      description TEXT,
      price NUMERIC(10, 2),
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT services_price_nonnegative CHECK (price IS NULL OR price >= 0),
      CONSTRAINT services_sort_order_nonnegative CHECK (sort_order >= 0)
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_services_name_lower ON services (LOWER(name));
    CREATE INDEX IF NOT EXISTS idx_services_public_order ON services (is_active, sort_order, name);
    ALTER TABLE tickets ADD COLUMN IF NOT EXISTS service_id INTEGER REFERENCES services(id) ON DELETE SET NULL;
    ALTER TABLE tickets ADD COLUMN IF NOT EXISTS service_name VARCHAR(160);
    ALTER TABLE completed_tickets ADD COLUMN IF NOT EXISTS service_id INTEGER REFERENCES services(id) ON DELETE SET NULL;
    ALTER TABLE completed_tickets ADD COLUMN IF NOT EXISTS service_name VARCHAR(160);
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
    CREATE INDEX IF NOT EXISTS idx_reviews_status_created_at ON reviews (status, created_at DESC);
    ALTER TABLE admins ADD COLUMN IF NOT EXISTS nickname VARCHAR(120);
    ALTER TABLE directordev ADD COLUMN IF NOT EXISTS nickname VARCHAR(120);
    ALTER TABLE user_sessions ADD COLUMN IF NOT EXISTS nickname VARCHAR(120);

    CREATE TABLE IF NOT EXISTS knowledge_articles (
      id SERIAL PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      category VARCHAR(100) NOT NULL DEFAULT 'general',
      author_name VARCHAR(255),
      content TEXT NOT NULL,
      is_published BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    ALTER TABLE knowledge_articles ADD COLUMN IF NOT EXISTS author_name VARCHAR(255);

    CREATE TABLE IF NOT EXISTS category_priority_settings (
      category TEXT PRIMARY KEY,
      priority TEXT NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS backup_settings (
      id INTEGER PRIMARY KEY DEFAULT 1,
      enabled BOOLEAN NOT NULL DEFAULT FALSE,
      interval_minutes INTEGER NOT NULL DEFAULT 1440,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT backup_settings_singleton CHECK (id = 1)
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

    INSERT INTO backup_settings (id, enabled, interval_minutes)
    VALUES (1, FALSE, 1440)
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO services (name, description, sort_order)
    VALUES
      ('Женские стрижки', 'Подбор формы, длины и укладки под стиль клиента и повседневный ритм.', 10),
      ('Мужские стрижки', 'Аккуратные классические и современные стрижки с учетом структуры волос.', 20),
      ('Детские стрижки', 'Спокойный формат визита для ребенка и понятный результат для родителей.', 30),
      ('Окрашивание', 'Обновление цвета, тонирование и подбор оттенка под внешность клиента.', 40),
      ('Сложное окрашивание', 'Блонд, растяжка цвета и мягкие переходы с предварительной консультацией.', 50),
      ('Укладки', 'Повседневные и вечерние укладки для съемки, события или важной встречи.', 60),
      ('Уход за волосами', 'Процедуры для мягкости, блеска и защиты волос после окрашивания или укладки.', 70),
      ('Консультация мастера', 'Помощь с выбором стрижки, цвета, ухода или плана восстановления волос.', 80),
      ('Восстановление волос', 'Комплексный уход для сухих, ослабленных или поврежденных волос.', 90)
    ON CONFLICT DO NOTHING;

    CREATE INDEX IF NOT EXISTS idx_tickets_priority ON tickets(priority);
    CREATE INDEX IF NOT EXISTS idx_tickets_category ON tickets(category);
    CREATE INDEX IF NOT EXISTS idx_tickets_sla_due_at ON tickets(sla_due_at);
    CREATE INDEX IF NOT EXISTS idx_tickets_viewed_at ON tickets(viewed_at);
    CREATE INDEX IF NOT EXISTS idx_tickets_appointment_at ON tickets(appointment_at);
    CREATE INDEX IF NOT EXISTS idx_completed_tickets_sla_met ON completed_tickets(sla_met);
    CREATE INDEX IF NOT EXISTS idx_knowledge_articles_category ON knowledge_articles(category);
    CREATE INDEX IF NOT EXISTS idx_knowledge_articles_is_published ON knowledge_articles(is_published);
    CREATE INDEX IF NOT EXISTS idx_knowledge_articles_created_at ON knowledge_articles(created_at DESC);
  `);
}
