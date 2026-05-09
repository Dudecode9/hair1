import { pool } from "../config/db.js";
import bcrypt from "bcrypt";

// Регистрация директора
export async function registerDirector(email, password) {
  const hashed = await bcrypt.hash(password, 10);

  const result = await pool.query(
    "INSERT INTO directordev (email, password) VALUES ($1, $2) RETURNING *",
    [email, hashed]
  );

  return result.rows[0];
}

// Логин директора
export async function loginDirector(email, password) {
  return verifyDirectorCredentials(email, password);
}

// 🔥 Смена пароля директора
export async function updateDirectorPassword(newPassword) {
  const hashed = await bcrypt.hash(newPassword, 10);

  const result = await pool.query(
    "UPDATE directordev SET password = $1 WHERE email = $2 RETURNING id, email",
    [hashed, process.env.DIRECTOR_EMAIL]
  );

  return result.rows[0];
}

export async function findDirectorByEmail(email) {
  const result = await pool.query(
    "SELECT id, email, password, nickname FROM directordev WHERE email = $1",
    [email]
  );

  return result.rows[0] || null;
}

export async function verifyDirectorCredentials(email, password) {
  const director = await findDirectorByEmail(email);
  if (!director) {
    return null;
  }

  const match = await bcrypt.compare(password, director.password);
  if (!match) {
    return null;
  }

  return { id: director.id, email: director.email, nickname: director.nickname };
}

export async function getSpecialistPerformance() {
  const result = await pool.query(
    `SELECT
       completed_tickets.admin_email,
       COALESCE(admins.nickname, completed_tickets.admin_email) AS admin_display_name,
       COUNT(*)::int AS closed_count,
       ROUND(AVG(EXTRACT(EPOCH FROM (COALESCE(completed_tickets.resolved_at, completed_tickets.completed_at) - completed_tickets.created_at)) / 60))::int AS avg_resolution_minutes,
       COUNT(*) FILTER (WHERE sla_met IS TRUE)::int AS sla_met_count,
       COUNT(*) FILTER (WHERE sla_met IS FALSE)::int AS sla_failed_count,
       ROUND(
         CASE
           WHEN COUNT(*) FILTER (WHERE sla_met IS NOT NULL) = 0 THEN 0
           ELSE 100.0 * COUNT(*) FILTER (WHERE sla_met IS TRUE) / COUNT(*) FILTER (WHERE sla_met IS NOT NULL)
         END,
         1
       )::float AS sla_success_rate
     FROM completed_tickets
     LEFT JOIN admins ON admins.email = completed_tickets.admin_email
     GROUP BY completed_tickets.admin_email, admins.nickname
     ORDER BY closed_count DESC, completed_tickets.admin_email ASC`
  );

  const summaryResult = await pool.query(
    `SELECT
       COUNT(*)::int AS total_closed,
       ROUND(AVG(EXTRACT(EPOCH FROM (COALESCE(resolved_at, completed_at) - created_at)) / 60))::int AS avg_resolution_minutes,
       COUNT(*) FILTER (WHERE sla_met IS TRUE)::int AS sla_met_count,
       COUNT(*) FILTER (WHERE sla_met IS FALSE)::int AS sla_failed_count,
       ROUND(
         CASE
           WHEN COUNT(*) FILTER (WHERE sla_met IS NOT NULL) = 0 THEN 0
           ELSE 100.0 * COUNT(*) FILTER (WHERE sla_met IS TRUE) / COUNT(*) FILTER (WHERE sla_met IS NOT NULL)
         END,
         1
       )::float AS sla_success_rate
     FROM completed_tickets`
  );

  return {
    specialists: result.rows,
    summary: summaryResult.rows[0],
  };
}
