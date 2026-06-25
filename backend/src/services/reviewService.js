import { pool } from "../config/db.js";

function createReviewError(message, statusCode = 400, code = "REVIEW_ERROR") {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

async function getActiveServiceById(serviceId) {
  const result = await pool.query(
    `SELECT id, name
     FROM services
     WHERE id = $1 AND is_active = TRUE`,
    [serviceId]
  );

  return result.rows[0] || null;
}

export async function listPublicReviews() {
  const result = await pool.query(
    `SELECT
       reviews.id,
       reviews.author_name,
       reviews.service_id,
       reviews.service_name,
       reviews.text,
       reviews.photo_url,
       reviews.status,
       reviews.created_at
     FROM reviews
     WHERE reviews.status = 'approved'
     ORDER BY reviews.created_at DESC, reviews.id DESC`
  );

  return result.rows;
}

export async function listReviews({ status } = {}) {
  const where = [];
  const values = [];

  if (status) {
    values.push(status);
    where.push(`reviews.status = $${values.length}`);
  }

  const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const result = await pool.query(
    `SELECT
       reviews.id,
       reviews.author_name,
       reviews.service_id,
       reviews.service_name,
       reviews.text,
       reviews.photo_url,
       reviews.status,
       reviews.created_at,
       reviews.moderated_at,
       reviews.moderated_by,
       COALESCE(directordev.nickname, directordev.email) AS moderator_display_name
     FROM reviews
     LEFT JOIN directordev ON directordev.id = reviews.moderated_by
     ${whereClause}
     ORDER BY reviews.created_at DESC, reviews.id DESC`,
    values
  );

  return result.rows;
}

export async function createReview({ authorName, serviceId, text }) {
  const service = await getActiveServiceById(serviceId);
  if (!service) {
    throw createReviewError("Выбранная услуга недоступна. Обновите список и выберите другую услугу.", 400, "SERVICE_UNAVAILABLE");
  }

  const result = await pool.query(
    `INSERT INTO reviews (author_name, service_id, service_name, text, status)
     VALUES ($1, $2, $3, $4, 'pending')
     RETURNING id, author_name, service_id, service_name, text, photo_url, status, created_at, moderated_at, moderated_by`,
    [authorName.trim(), service.id, service.name, text.trim()]
  );

  return result.rows[0];
}

export async function updateReviewStatus(id, status, moderatorId) {
  const result = await pool.query(
    `UPDATE reviews
     SET status = $2,
         moderated_at = CURRENT_TIMESTAMP,
         moderated_by = $3
     WHERE id = $1
     RETURNING id, author_name, service_id, service_name, text, photo_url, status, created_at, moderated_at, moderated_by`,
    [id, status, moderatorId]
  );

  const review = result.rows[0];
  if (!review) {
    throw createReviewError("Отзыв не найден", 404, "REVIEW_NOT_FOUND");
  }

  return review;
}

export async function updateReviewPhoto(id, photoUrl) {
  const result = await pool.query(
    `UPDATE reviews
     SET photo_url = $2
     WHERE id = $1
     RETURNING id, author_name, service_id, service_name, text, photo_url, status, created_at, moderated_at, moderated_by`,
    [id, photoUrl || null]
  );

  const review = result.rows[0];
  if (!review) {
    throw createReviewError("Отзыв не найден", 404, "REVIEW_NOT_FOUND");
  }

  return review;
}
