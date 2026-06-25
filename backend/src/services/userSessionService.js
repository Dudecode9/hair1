import { pool } from "../config/db.js";

export async function createUserSession({ sessionJti, user, ip, userAgent }) {
  await pool.query(
    `INSERT INTO user_sessions
      (session_jti, user_id, email, nickname, role, ip, user_agent)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (session_jti) DO UPDATE
     SET last_seen_at = CURRENT_TIMESTAMP,
         logout_at = NULL,
         is_online = TRUE,
         nickname = EXCLUDED.nickname,
         ip = EXCLUDED.ip,
         user_agent = EXCLUDED.user_agent`,
    [sessionJti, user.id, user.email, user.nickname || null, user.role, ip, userAgent]
  );
}

export async function touchUserSession(sessionJti) {
  if (!sessionJti) {
    return;
  }

  await pool.query(
    `UPDATE user_sessions
     SET last_seen_at = CURRENT_TIMESTAMP,
         is_online = TRUE
     WHERE session_jti = $1`,
    [sessionJti]
  );
}

export async function endUserSession(sessionJti) {
  if (!sessionJti) {
    return;
  }

  await pool.query(
    `UPDATE user_sessions
     SET logout_at = CURRENT_TIMESTAMP,
         is_online = FALSE
     WHERE session_jti = $1`,
    [sessionJti]
  );
}

export async function endUserSessionsForUser(userId, role) {
  await pool.query(
    `UPDATE user_sessions
     SET logout_at = CURRENT_TIMESTAMP,
         is_online = FALSE
     WHERE user_id = $1
       AND role = $2
       AND logout_at IS NULL`,
    [userId, role]
  );
}

export async function markInactiveSessions(idleMinutes = 3) {
  await pool.query(
    `UPDATE user_sessions
     SET is_online = FALSE
     WHERE is_online = TRUE
       AND last_seen_at < CURRENT_TIMESTAMP - ($1::text || ' minutes')::interval`,
    [String(idleMinutes)]
  );
}

export async function listOnlineUsers(idleMinutes = 3) {
  await markInactiveSessions(idleMinutes);

  const result = await pool.query(
    `SELECT
       MIN(id) AS id,
       user_id,
       email,
       MAX(nickname) AS nickname,
       role,
       MIN(login_at) AS login_at,
       MAX(last_seen_at) AS last_seen_at,
       COUNT(*)::int AS device_count,
       ARRAY_AGG(DISTINCT ip) FILTER (WHERE ip IS NOT NULL) AS ips,
       ARRAY_AGG(DISTINCT user_agent) FILTER (WHERE user_agent IS NOT NULL) AS user_agents,
       BOOL_OR(is_online) AS is_online
     FROM user_sessions
     WHERE is_online = TRUE
     GROUP BY user_id, email, role
     ORDER BY MAX(last_seen_at) DESC`
  );

  return result.rows;
}
