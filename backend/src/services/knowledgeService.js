import { pool } from "../config/db.js";

export async function listKnowledgeArticles(filters = {}) {
  const where = ["is_published = TRUE"];
  const values = [];

  if (filters.category) {
    values.push(filters.category);
    where.push(`category = $${values.length}`);
  }

  if (filters.search) {
    values.push(`%${filters.search}%`);
    where.push(`(title ILIKE $${values.length} OR content ILIKE $${values.length})`);
  }

  const result = await pool.query(
    `SELECT id, title, category, author_name, content, is_published, created_at, updated_at
     FROM knowledge_articles
     WHERE ${where.join(" AND ")}
     ORDER BY updated_at DESC, created_at DESC
     LIMIT 100`,
    values
  );

  return result.rows;
}

export async function getKnowledgeArticleById(id) {
  const result = await pool.query(
    `SELECT id, title, category, author_name, content, is_published, created_at, updated_at
     FROM knowledge_articles
     WHERE id = $1 AND is_published = TRUE`,
    [id]
  );

  return result.rows[0] || null;
}

export async function createKnowledgeArticle({ title, category, authorName, author_name, content }) {
  const normalizedAuthor = String(authorName || author_name || "").trim() || null;
  const result = await pool.query(
    `INSERT INTO knowledge_articles (title, category, author_name, content)
     VALUES ($1, $2, $3, $4)
     RETURNING id, title, category, author_name, content, is_published, created_at, updated_at`,
    [title, category || "general", normalizedAuthor, content]
  );

  return result.rows[0];
}

export async function updateKnowledgeArticle(id, { title, category, authorName, author_name, content }) {
  const normalizedAuthor = authorName ?? author_name;
  const result = await pool.query(
    `UPDATE knowledge_articles
     SET title = COALESCE($2, title),
         category = COALESCE($3, category),
         author_name = COALESCE($4, author_name),
         content = COALESCE($5, content),
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $1
     RETURNING id, title, category, author_name, content, is_published, created_at, updated_at`,
    [id, title, category, normalizedAuthor, content]
  );

  return result.rows[0] || null;
}

export async function hideKnowledgeArticle(id) {
  const result = await pool.query(
    `UPDATE knowledge_articles
     SET is_published = FALSE,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $1
     RETURNING id, title, category, is_published`,
    [id]
  );

  return result.rows[0] || null;
}
