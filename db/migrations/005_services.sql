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
