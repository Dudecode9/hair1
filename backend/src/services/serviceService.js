import { pool } from "../config/db.js";

function createServiceError(message, statusCode, code) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

function normalizeDescription(value) {
  if (value === undefined) {
    return undefined;
  }

  return String(value || "").trim() || null;
}

function normalizePrice(value) {
  if (value === undefined) {
    return undefined;
  }

  return value === null || value === "" ? null : Number(value);
}

export async function listServices({ includeInactive = false } = {}) {
  const result = await pool.query(
    `SELECT id, name, description, price, is_active, sort_order, created_at, updated_at
     FROM services
     ${includeInactive ? "" : "WHERE is_active = TRUE"}
     ORDER BY sort_order ASC, name ASC, id ASC`
  );

  return result.rows;
}

export async function getServiceById(id) {
  const result = await pool.query(
    `SELECT id, name, description, price, is_active, sort_order, created_at, updated_at
     FROM services
     WHERE id = $1`,
    [id]
  );

  return result.rows[0] || null;
}

export async function createService({ name, description, price, sortOrder }) {
  try {
    const result = await pool.query(
      `INSERT INTO services (name, description, price, sort_order)
       VALUES ($1, $2, $3, COALESCE($4, (SELECT COALESCE(MAX(sort_order), 0) + 10 FROM services)))
       RETURNING id, name, description, price, is_active, sort_order, created_at, updated_at`,
      [name.trim(), normalizeDescription(description), normalizePrice(price), sortOrder]
    );

    return result.rows[0];
  } catch (error) {
    if (error.code === "23505") {
      throw createServiceError("Услуга с таким названием уже существует", 409, "SERVICE_NAME_CONFLICT");
    }
    throw error;
  }
}

export async function updateService(id, changes) {
  const current = await getServiceById(id);
  if (!current) {
    throw createServiceError("Услуга не найдена", 404, "SERVICE_NOT_FOUND");
  }

  const next = {
    name: changes.name === undefined ? current.name : changes.name.trim(),
    description: changes.description === undefined ? current.description : normalizeDescription(changes.description),
    price: changes.price === undefined ? current.price : normalizePrice(changes.price),
    isActive: changes.isActive === undefined ? current.is_active : changes.isActive,
    sortOrder: changes.sortOrder === undefined ? current.sort_order : changes.sortOrder,
  };

  try {
    const result = await pool.query(
      `UPDATE services
       SET name = $2,
           description = $3,
           price = $4,
           is_active = $5,
           sort_order = $6,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING id, name, description, price, is_active, sort_order, created_at, updated_at`,
      [id, next.name, next.description, next.price, next.isActive, next.sortOrder]
    );

    return result.rows[0];
  } catch (error) {
    if (error.code === "23505") {
      throw createServiceError("Услуга с таким названием уже существует", 409, "SERVICE_NAME_CONFLICT");
    }
    throw error;
  }
}

export async function deleteService(id) {
  const service = await getServiceById(id);
  if (!service) {
    throw createServiceError("Услуга не найдена", 404, "SERVICE_NOT_FOUND");
  }

  const usageResult = await pool.query(
    `SELECT
       (SELECT COUNT(*)::int FROM tickets WHERE service_id = $1) +
       (SELECT COUNT(*)::int FROM completed_tickets WHERE service_id = $1) AS usage_count`,
    [id]
  );
  const usageCount = usageResult.rows[0]?.usage_count || 0;

  if (usageCount > 0) {
    throw createServiceError(
      "Услуга используется в заявках. Отключите её вместо удаления.",
      409,
      "SERVICE_IN_USE"
    );
  }

  await pool.query("DELETE FROM services WHERE id = $1", [id]);
  return service;
}
