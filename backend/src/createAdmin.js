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

  if (password.length < 8) {
    throw new Error("ADMIN_PASSWORD must be at least 8 characters long");
  }

  const hashed = await bcrypt.hash(password, 10);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const adminResult = await client.query(
      `INSERT INTO admins (email, password, nickname)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE
       SET password = EXCLUDED.password,
           nickname = EXCLUDED.nickname
       RETURNING id, email, nickname`,
      [email, hashed, nickname]
    );

    const directorResult = await client.query(
      `INSERT INTO directordev (email, password, nickname)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE
       SET password = EXCLUDED.password,
           nickname = EXCLUDED.nickname
       RETURNING id, email, nickname`,
      [email, hashed, nickname]
    );

    await client.query("COMMIT");
    console.log(`Admin ready: ${adminResult.rows[0].email}`);
    console.log(`Director ready: ${directorResult.rows[0].email}`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  await pool.end();
}

createAdmin().catch(async (error) => {
  console.error(error.message);
  await pool.end();
  process.exit(1);
});
