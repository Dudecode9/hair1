import "dotenv/config";
import bcrypt from "bcrypt";
import { pool } from "./config/db.js";

function getRequiredEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
}

async function createDirector() {
  const email = getRequiredEnv("DIRECTOR_EMAIL");
  const password = getRequiredEnv("DIRECTOR_PASSWORD");
  const nickname = process.env.DIRECTOR_NICKNAME?.trim() || null;
  const allowExisting = process.env.BOOTSTRAP_ALLOW_EXISTING === "true";

  if (password.length < 8) {
    throw new Error("Password must be at least 8 characters long");
  }

  const existing = await pool.query("SELECT id, email FROM directordev ORDER BY id ASC LIMIT 1");
  if (existing.rowCount > 0 && !allowExisting) {
    console.log(`Director already exists: ${existing.rows[0].email}`);
    await pool.end();
    return;
  }

  const hashed = await bcrypt.hash(password, 10);

  if (existing.rowCount > 0) {
    const result = await pool.query(
      `UPDATE directordev
       SET email = $1,
           password = $2,
           nickname = $3
       WHERE id = $4
       RETURNING id, email, nickname`,
      [email, hashed, nickname, existing.rows[0].id]
    );

    console.log(`Director ready: ${result.rows[0].email}`);
    await pool.end();
    return;
  }

  const result = await pool.query(
    `INSERT INTO directordev (email, password, nickname)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE
     SET password = EXCLUDED.password,
         nickname = EXCLUDED.nickname
     RETURNING id, email, nickname`,
    [email, hashed, nickname]
  );

  console.log(`Director ready: ${result.rows[0].email}`);
  await pool.end();
}

createDirector().catch(async (error) => {
  console.error(error.message);
  await pool.end();
  process.exit(1);
});
