import bcrypt from "bcrypt";
import { pool } from "../config/db.js";
import { logger } from "../utils/logger.js";

const DEFAULT_DIRECTOR = {
  email: "director@gmail.com",
  password: "diR!8812",
  nickname: "Director",
};

const DEFAULT_ADMIN = {
  email: "admin@gmail.com",
  password: "adR!8812",
  nickname: "Admin",
};

function getBootstrapAccount(prefix, defaults) {
  const email = process.env[`INITIAL_${prefix}_EMAIL`]?.trim() || defaults.email;
  const password = process.env[`INITIAL_${prefix}_PASSWORD`] || defaults.password;
  const nickname = process.env[`INITIAL_${prefix}_NICKNAME`]?.trim() || defaults.nickname;

  if (password.length < 8 || password.length > 72) {
    throw new Error(`INITIAL_${prefix}_PASSWORD must contain from 8 to 72 characters`);
  }

  return { email, password, nickname };
}

async function insertInitialAccount(client, tableName, account) {
  const countResult = await client.query(`SELECT COUNT(*)::int AS count FROM ${tableName}`);
  if (countResult.rows[0].count > 0) {
    return null;
  }

  const passwordHash = await bcrypt.hash(account.password, 10);
  const result = await client.query(
    `INSERT INTO ${tableName} (email, password, nickname)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING
     RETURNING id, email, nickname`,
    [account.email, passwordHash, account.nickname]
  );

  return result.rows[0] || null;
}

export async function bootstrapInitialAccounts() {
  const director = getBootstrapAccount("DIRECTOR", DEFAULT_DIRECTOR);
  const admin = getBootstrapAccount("ADMIN", DEFAULT_ADMIN);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock($1)", [881204]);

    const createdDirector = await insertInitialAccount(client, "directordev", director);
    const createdAdmin = await insertInitialAccount(client, "admins", admin);

    await client.query("COMMIT");

    if (createdDirector) {
      logger.info("bootstrap.director.created", { email: createdDirector.email });
    }
    if (createdAdmin) {
      logger.info("bootstrap.admin.created", { email: createdAdmin.email });
    }

    return {
      directorCreated: Boolean(createdDirector),
      adminCreated: Boolean(createdAdmin),
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
