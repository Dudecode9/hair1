-- Adds an optional author field for knowledge base articles.

ALTER TABLE knowledge_articles
ADD COLUMN IF NOT EXISTS author_name VARCHAR(255);
