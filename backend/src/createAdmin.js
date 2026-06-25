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

async function createAdmin() {
  const email = getRequiredEnv("ADMIN_EMAIL");
  const password = getRequiredEnv("ADMIN_PASSWORD");
  const nickname = process.env.ADMIN_NICKNAME?.trim() || null;
  const allowExisting = process.env.BOOTSTRAP_ALLOW_EXISTING === "true";

  if (password.length < 8) {
    throw new Error("ADMIN_PASSWORD must be at least 8 characters long");
  }

  const existing = await pool.query("SELECT id, email FROM admins ORDER BY id ASC LIMIT 1");
  if (existing.rowCount > 0 && !allowExisting) {
    console.log(`Admin already exists: ${existing.rows[0].email}`);
    await pool.end();
    return;
  }
  const hashed = await bcrypt.hash(password, 10);

  if (existing.rowCount > 0) {
    const result = await pool.query(
      `UPDATE admins
       SET email = $1,
           password = $2,
           nickname = $3
       WHERE id = $4
       RETURNING id, email, nickname`,
      [email, hashed, nickname, existing.rows[0].id]
    );

    console.log(`Admin ready: ${result.rows[0].email}`);
    await pool.end();
    return;
  }

  const result = await pool.query(
    `INSERT INTO admins (email, password, nickname)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE
     SET password = EXCLUDED.password,
         nickname = EXCLUDED.nickname
     RETURNING id, email, nickname`,
    [email, hashed, nickname]
  );

  console.log(`Admin ready: ${result.rows[0].email}`);

  await pool.end();
}

createAdmin().catch(async (error) => {
  console.error(error.message);
  await pool.end();
  process.exit(1);
});
