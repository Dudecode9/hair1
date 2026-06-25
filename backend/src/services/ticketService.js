import { pool } from "../config/db.js";
import { buildPaginatedResult, normalizePaginationQuery } from "../utils/pagination.js";

export const SLA_HOURS_BY_PRIORITY = {
  low: 72,
  medium: 48,
  high: 24,
  critical: 4,
};

export const TICKET_CATEGORIES = ["access", "software", "hardware", "network", "services", "other"];
export const TICKET_PRIORITIES = Object.keys(SLA_HOURS_BY_PRIORITY);

const DEFAULT_PRIORITY_BY_CATEGORY = {
  access: "high",
  software: "medium",
  hardware: "medium",
  network: "high",
  services: "medium",
  other: "low",
};

export function normalizeTicketCategory(category = "other") {
  const allowed = new Set(TICKET_CATEGORIES);
  return allowed.has(category) ? category : "other";
}

export function normalizeTicketPriority(priority = "medium") {
  const allowed = new Set(TICKET_PRIORITIES);
  return allowed.has(priority) ? priority : "medium";
}

export function calculateSlaDueAt(priority = "medium", createdAt = new Date()) {
  const normalizedPriority = normalizeTicketPriority(priority);
  const dueAt = new Date(createdAt);
  dueAt.setHours(dueAt.getHours() + SLA_HOURS_BY_PRIORITY[normalizedPriority]);
  return dueAt;
}

async function ensureCategoryPrioritySettings() {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS category_priority_settings (
      category TEXT PRIMARY KEY,
      priority TEXT NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`
  );

  await pool.query(
    `INSERT INTO category_priority_settings (category, priority)
     VALUES
       ('access', 'high'),
       ('software', 'medium'),
       ('hardware', 'medium'),
       ('network', 'high'),
       ('services', 'medium'),
       ('other', 'low')
     ON CONFLICT (category) DO NOTHING`
  );
}

export async function getCategoryPrioritySettings() {
  await ensureCategoryPrioritySettings();

  const result = await pool.query(
    `SELECT category, priority, updated_at
     FROM category_priority_settings
     ORDER BY CASE category
       WHEN 'access' THEN 1
       WHEN 'software' THEN 2
       WHEN 'hardware' THEN 3
       WHEN 'network' THEN 4
       WHEN 'services' THEN 5
       ELSE 6
     END`
  );

  return result.rows;
}

export async function getPriorityForCategory(category = "other") {
  await ensureCategoryPrioritySettings();

  const normalizedCategory = normalizeTicketCategory(category);
  const result = await pool.query(
    "SELECT priority FROM category_priority_settings WHERE category = $1",
    [normalizedCategory]
  );

  return normalizeTicketPriority(result.rows[0]?.priority || DEFAULT_PRIORITY_BY_CATEGORY[normalizedCategory]);
}

export async function updateCategoryPriority(category, priority) {
  await ensureCategoryPrioritySettings();

  const normalizedCategory = normalizeTicketCategory(category);
  const normalizedPriority = normalizeTicketPriority(priority);

  const result = await pool.query(
    `INSERT INTO category_priority_settings (category, priority, updated_at)
     VALUES ($1, $2, CURRENT_TIMESTAMP)
     ON CONFLICT (category) DO UPDATE
     SET priority = EXCLUDED.priority,
         updated_at = CURRENT_TIMESTAMP
     RETURNING category, priority, updated_at`,
    [normalizedCategory, normalizedPriority]
  );

  return result.rows[0];
}

export async function applyCategoryPriorityToActiveTickets(category, priority) {
  const normalizedCategory = normalizeTicketCategory(category);
  const normalizedPriority = normalizeTicketPriority(priority);
  const hours = SLA_HOURS_BY_PRIORITY[normalizedPriority];

  const result = await pool.query(
    `UPDATE tickets
     SET priority = $2,
         sla_due_at = created_at + ($3::text || ' hours')::interval
     WHERE category = $1
       AND status IN ('active', 'in_progress')
     RETURNING *`,
    [normalizedCategory, normalizedPriority, String(hours)]
  );

  return result.rows;
}

export async function createTicket(email, clientName, phone, serviceId, message, category = "other") {
  const normalizedCategory = normalizeTicketCategory(category);
  const normalizedPriority = await getPriorityForCategory(normalizedCategory);
  const slaDueAt = calculateSlaDueAt(normalizedPriority);
  const normalizedEmail = email || "client@beauty.local";
  const normalizedClientName = clientName?.trim() || "Клиент";
  const normalizedMessage = message || "Заявка с сайта: клиент оставил номер телефона.";

  const serviceResult = await pool.query(
    `SELECT id, name
     FROM services
     WHERE id = $1 AND is_active = TRUE`,
    [serviceId]
  );
  const service = serviceResult.rows[0];

  if (!service) {
    const error = new Error("Выбранная услуга недоступна. Обновите список и выберите другую услугу.");
    error.code = "SERVICE_UNAVAILABLE";
    throw error;
  }

  const result = await pool.query(
    `INSERT INTO tickets
      (email, client_name, phone, message, category, priority, sla_due_at, status, service_id, service_name)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'active', $8, $9)
     RETURNING *`,
    [
      normalizedEmail,
      normalizedClientName,
      phone,
      normalizedMessage,
      normalizedCategory,
      normalizedPriority,
      slaDueAt,
      service.id,
      service.name,
    ]
  );
  return result.rows[0];
}

export async function getAllTickets(filters = {}) {
  return listTicketsFromTable("tickets", "created_at", filters);
}

export async function getTicketById(id) {
  const result = await pool.query("SELECT * FROM tickets WHERE id = $1", [id]);
  return result.rows[0];
}

export async function updateTicketPriority(id, priority) {
  const ticket = await getTicketById(id);
  if (!ticket) {
    throw new Error("Ticket not found");
  }

  const normalizedPriority = normalizeTicketPriority(priority);
  const slaDueAt = calculateSlaDueAt(normalizedPriority, new Date(ticket.created_at));

  const result = await pool.query(
    `UPDATE tickets
     SET priority = $2,
         sla_due_at = $3
     WHERE id = $1
     RETURNING *`,
    [id, normalizedPriority, slaDueAt]
  );

  return result.rows[0];
}

export async function deleteTicket(id) {
  const result = await pool.query("DELETE FROM tickets WHERE id = $1 RETURNING id", [id]);
  if (!result.rows[0]) {
    throw new Error("Ticket not found");
  }

  return { success: true };
}

export async function markTicketViewed(id) {
  const result = await pool.query(
    `UPDATE tickets
     SET viewed_at = COALESCE(viewed_at, CURRENT_TIMESTAMP)
     WHERE id = $1
     RETURNING *`,
    [id]
  );

  if (!result.rows[0]) {
    throw new Error("Ticket not found");
  }

  return result.rows[0];
}

export async function moveTicketToOrder(id, adminEmail, details = {}) {
  const ticket = await getTicketById(id);
  if (!ticket) {
    throw new Error("Ticket not found");
  }

  const result = await pool.query(
    `UPDATE tickets
     SET status = 'in_progress',
         admin_email = $2,
         viewed_at = COALESCE(viewed_at, CURRENT_TIMESTAMP),
         appointment_at = NULLIF($3, '')::timestamp,
         price = $4,
         admin_note = NULLIF($5, '')
     WHERE id = $1
     RETURNING *`,
    [
      id,
      adminEmail,
      details.appointmentAt || null,
      details.price ?? null,
      details.adminNote || null,
    ]
  );

  return result.rows[0];
}

export async function getCompletedTickets(filters = {}) {
  return listTicketsFromTable("completed_tickets", "completed_at", filters);
}

export async function completeTicket(id, adminEmail) {
  const ticket = await getTicketById(id);
  if (!ticket) {
    throw new Error("Ticket not found");
  }

  const adminResult = await pool.query("SELECT id, email FROM admins WHERE email = $1", [adminEmail]);
  const admin = adminResult.rows[0];

  if (!admin) {
    throw new Error("Admin not found");
  }

  const resolvedAt = new Date();
  const slaMet = ticket.sla_due_at ? resolvedAt <= new Date(ticket.sla_due_at) : null;

  await pool.query(
    `INSERT INTO completed_tickets
      (original_ticket_id, email, client_name, phone, message, category, priority, created_at, sla_due_at, resolved_at, sla_met, admin_id, admin_email, viewed_at, appointment_at, price, admin_note, service_id, service_name)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)`,
    [
      ticket.id,
      ticket.email,
      ticket.client_name,
      ticket.phone,
      ticket.message,
      ticket.category || "other",
      ticket.priority || "medium",
      ticket.created_at,
      ticket.sla_due_at,
      resolvedAt,
      slaMet,
      admin.id,
      admin.email,
      ticket.viewed_at,
      ticket.appointment_at,
      ticket.price,
      ticket.admin_note,
      ticket.service_id,
      ticket.service_name,
    ]
  );

  await pool.query("DELETE FROM tickets WHERE id = $1", [id]);

  return { success: true };
}

export async function markTicketInProgress(id, adminEmail) {
  const ticket = await getTicketById(id);
  if (!ticket) {
    throw new Error("Ticket not found");
  }

  const result = await pool.query(
    `UPDATE tickets
     SET status = 'in_progress',
         admin_email = $2
     WHERE id = $1
     RETURNING *`,
    [id, adminEmail]
  );

  return result.rows[0];
}

export async function clearCompletedTickets() {
  await pool.query("DELETE FROM completed_tickets");
  return { success: true };
}

export async function restoreCompletedTicket(id) {
  const result = await pool.query("SELECT * FROM completed_tickets WHERE id = $1", [id]);
  const ticket = result.rows[0];

  if (!ticket) {
    throw new Error("Completed ticket not found");
  }

  await pool.query(
    `INSERT INTO tickets
      (email, client_name, phone, message, category, priority, sla_due_at, status, admin_email, created_at, viewed_at, appointment_at, price, admin_note, service_id, service_name)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'active', NULL, $8, $9, $10, $11, $12, $13, $14)`,
    [
      ticket.email,
      ticket.client_name,
      ticket.phone,
      ticket.message,
      ticket.category || "other",
      ticket.priority || "medium",
      ticket.sla_due_at,
      ticket.created_at,
      ticket.viewed_at,
      ticket.appointment_at,
      ticket.price,
      ticket.admin_note,
      ticket.service_id,
      ticket.service_name,
    ]
  );

  await pool.query("DELETE FROM completed_tickets WHERE id = $1", [id]);

  return { success: true };
}

async function listTicketsFromTable(tableName, dateColumn, filters) {
  const { page, pageSize, offset } = normalizePaginationQuery(filters, {
    page: 1,
    pageSize: 10,
    maxPageSize: 100,
  });

  const where = [];
  const values = [];

  if (filters.email) {
    values.push(`%${filters.email}%`);
    where.push(`${tableName}.email ILIKE $${values.length}`);
  }

  if (filters.status && tableName === "tickets") {
    values.push(filters.status);
    where.push(`${tableName}.status = $${values.length}`);
  }

  if (filters.category) {
    values.push(filters.category);
    where.push(`${tableName}.category = $${values.length}`);
  }

  if (filters.priority) {
    values.push(filters.priority);
    where.push(`${tableName}.priority = $${values.length}`);
  }

  if (filters.dateFrom) {
    values.push(filters.dateFrom);
    where.push(`${tableName}.${dateColumn} >= $${values.length}::timestamp`);
  }

  if (filters.dateTo) {
    values.push(filters.dateTo);
    where.push(`${tableName}.${dateColumn} <= $${values.length}::timestamp`);
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM ${tableName} ${whereClause}`,
    values
  );

  values.push(pageSize, offset);
  const result = await pool.query(
    `SELECT ${tableName}.*, COALESCE(admins.nickname, ${tableName}.admin_email) AS admin_display_name
     FROM ${tableName}
     LEFT JOIN admins ON admins.email = ${tableName}.admin_email
     ${whereClause}
     ORDER BY ${tableName}.${dateColumn} DESC
     LIMIT $${values.length - 1}
     OFFSET $${values.length}`,
    values
  );

  return buildPaginatedResult(result.rows, countResult.rows[0].total, page, pageSize);
}
