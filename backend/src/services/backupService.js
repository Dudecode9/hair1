import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { z } from "zod";
import { pool } from "../config/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const backupDir = process.env.BACKUP_DIR || path.resolve(__dirname, "../../../backups");
const AUTO_BACKUP_RETENTION_COUNT = Number(process.env.AUTO_BACKUP_RETENTION_COUNT || 20);

const backupTables = [
  "admins",
  "directordev",
  "services",
  "reviews",
  "tickets",
  "completed_tickets",
  "knowledge_articles",
  "category_priority_settings",
  "audit_logs",
];

const sessionTables = [
  "refresh_tokens",
  "user_sessions",
];

const serialIdTables = [
  "admins",
  "directordev",
  "tickets",
  "completed_tickets",
  "services",
  "reviews",
  "knowledge_articles",
  "audit_logs",
];

const DEFAULT_BACKUP_SETTINGS = {
  enabled: false,
  intervalMinutes: 1440,
};

const timestamp = z.string().trim().min(1).max(80).nullable().optional();
const nullableString = (max) => z.string().max(max).nullable().optional();
const nullableMoney = z.union([
  z.number().nonnegative(),
  z.string().trim().regex(/^\d+(\.\d{1,2})?$/),
]).nullable().optional();
const id = z.coerce.number().int().positive();

const backupRowSchemas = {
  admins: z.object({
    id,
    email: z.string().trim().email().max(255),
    password: z.string().min(20).max(255),
    nickname: nullableString(120),
    created_at: timestamp,
  }).strict(),
  directordev: z.object({
    id,
    email: z.string().trim().email().max(255),
    password: z.string().min(20).max(255),
    nickname: nullableString(120),
    created_at: timestamp,
  }).strict(),
  tickets: z.object({
    id,
    email: z.string().trim().email().max(255),
    client_name: nullableString(255),
    phone: z.string().trim().min(1).max(100),
    message: z.string().min(1).max(20000),
    category: z.string().trim().min(1).max(100).nullable().optional(),
    priority: z.string().trim().min(1).max(30).nullable().optional(),
    status: z.string().trim().min(1).max(30).nullable().optional(),
    admin_email: nullableString(255),
    sla_due_at: timestamp,
    created_at: timestamp,
    viewed_at: timestamp,
    appointment_at: timestamp,
    price: nullableMoney,
    admin_note: nullableString(20000),
    service_id: z.coerce.number().int().positive().nullable().optional(),
    service_name: nullableString(160),
  }).strict(),
  completed_tickets: z.object({
    id,
    original_ticket_id: id,
    email: z.string().trim().email().max(255),
    client_name: nullableString(255),
    phone: z.string().trim().min(1).max(100),
    message: z.string().min(1).max(20000),
    category: z.string().trim().min(1).max(100).nullable().optional(),
    priority: z.string().trim().min(1).max(30).nullable().optional(),
    created_at: timestamp,
    sla_due_at: timestamp,
    resolved_at: timestamp,
    sla_met: z.boolean().nullable().optional(),
    completed_at: timestamp,
    admin_id: id,
    admin_email: z.string().trim().email().max(255),
    viewed_at: timestamp,
    appointment_at: timestamp,
    price: nullableMoney,
    admin_note: nullableString(20000),
    service_id: z.coerce.number().int().positive().nullable().optional(),
    service_name: nullableString(160),
  }).strict(),
  services: z.object({
    id,
    name: z.string().trim().min(2).max(160),
    description: nullableString(2000),
    price: nullableMoney,
    is_active: z.boolean(),
    sort_order: z.coerce.number().int().min(0),
    created_at: timestamp,
    updated_at: timestamp,
  }).strict(),
  reviews: z.object({
    id,
    author_name: z.string().trim().min(2).max(120),
    service_id: z.coerce.number().int().positive().nullable().optional(),
    service_name: nullableString(160),
    text: z.string().min(1).max(20000),
    status: z.enum(["pending", "approved", "rejected"]),
    photo_url: nullableString(2000),
    created_at: timestamp,
    moderated_at: timestamp,
    moderated_by: z.coerce.number().int().positive().nullable().optional(),
  }).strict(),
  knowledge_articles: z.object({
    id,
    title: z.string().trim().min(1).max(255),
    category: z.string().trim().min(1).max(100),
    author_name: nullableString(255),
    content: z.string().min(1).max(50000),
    is_published: z.boolean(),
    created_at: timestamp,
    updated_at: timestamp,
  }).strict(),
  category_priority_settings: z.object({
    category: z.string().trim().min(1).max(100),
    priority: z.string().trim().min(1).max(30),
    updated_at: timestamp,
  }).strict(),
  audit_logs: z.object({
    id,
    category: z.string().trim().min(1).max(50),
    event_type: z.string().trim().min(1).max(100),
    actor_user_id: z.coerce.number().int().positive().nullable().optional(),
    actor_email: nullableString(255),
    actor_role: nullableString(50),
    target_type: nullableString(50),
    target_id: nullableString(255),
    status: z.string().trim().min(1).max(30),
    message: z.string().min(1).max(20000),
    ip: nullableString(100),
    user_agent: nullableString(2000),
    metadata: z.record(z.string(), z.unknown()).nullable().optional(),
    created_at: timestamp,
  }).strict(),
};

const backupPayloadSchema = z.object({
  meta: z.object({
    app: z.string().optional(),
    format: z.literal("helpdesk-json-backup-v1"),
    createdAt: z.string().optional(),
    createdBy: z.object({
      id: z.union([z.string(), z.number()]).optional(),
      email: z.string().email().optional(),
      role: z.string().optional(),
    }).nullable().optional(),
    uploadedAt: z.string().optional(),
    uploadedBy: z.object({
      id: z.union([z.string(), z.number()]).optional(),
      email: z.string().email().optional(),
      role: z.string().optional(),
    }).nullable().optional(),
    automatic: z.boolean().optional(),
    tables: z.array(z.enum(backupTables)).optional(),
  }).passthrough(),
  data: z.object(Object.fromEntries(
    backupTables.map((tableName) => [
      tableName,
      tableName === "services" || tableName === "reviews"
        ? z.array(backupRowSchemas[tableName]).max(10000).optional().default([])
        : z.array(backupRowSchemas[tableName]).max(10000),
    ])
  )).strict(),
}).strict();

const insertColumnsByTable = Object.fromEntries(
  backupTables.map((tableName) => [tableName, Object.keys(backupRowSchemas[tableName].shape)])
);

function buildBackupName(date = new Date(), { automatic = false } = {}) {
  const timestamp = date.toISOString().replace(/[:.]/g, "-");
  return `${automatic ? "helpdesk_auto_backup" : "helpdesk_backup"}_${timestamp}.json`;
}

function assertBackupFileName(fileName) {
  if (!/^helpdesk_(?:auto_)?backup_[\w.-]+\.json$/.test(fileName)) {
    throw new Error("Invalid backup file name");
  }
}

function normalizeBackupFileName(fileName) {
  const baseName = path.basename(String(fileName || ""));
  const normalized = baseName.endsWith(".json") ? baseName : `${baseName}.json`;
  if (/^helpdesk_(?:auto_)?backup_[\w.-]+\.json$/.test(normalized)) {
    return normalized;
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const safePart = normalized
    .replace(/\.json$/i, "")
    .replace(/[^\w.-]+/g, "_")
    .slice(0, 60);
  return `helpdesk_backup_uploaded_${timestamp}_${safePart || "file"}.json`;
}

async function ensureBackupDir() {
  await fs.mkdir(backupDir, { recursive: true });
}

async function readBackupPayload(filePath) {
  const content = await fs.readFile(filePath, "utf8");
  const payload = JSON.parse(content);
  return validateBackupPayload(payload);
}

function validateBackupPayload(payload) {
  const result = backupPayloadSchema.safeParse(payload);
  if (!result.success) {
    throw new Error("Invalid backup format or contents");
  }

  return result.data;
}

async function pruneAutomaticBackups(limit = AUTO_BACKUP_RETENTION_COUNT) {
  if (!limit || limit < 1) {
    return;
  }

  const backups = await listBackups();
  const automaticBackups = backups
    .filter((backup) => backup.fileName.startsWith("helpdesk_auto_backup_"))
    .sort((left, right) => new Date(right.updatedAt) - new Date(left.updatedAt));

  const staleBackups = automaticBackups.slice(limit);
  await Promise.all(staleBackups.map((backup) => deleteBackup(backup.fileName).catch(() => {})));
}

export async function createBackup(actor = null, options = {}) {
  await ensureBackupDir();

  const data = {};
  for (const tableName of backupTables) {
    const result = await pool.query(`SELECT * FROM ${tableName} ORDER BY 1 ASC`);
    data[tableName] = result.rows;
  }

  const createdAt = new Date();
  const payload = {
    meta: {
      app: "AHelpDesk Prime",
      format: "helpdesk-json-backup-v1",
      createdAt: createdAt.toISOString(),
      createdBy: actor ? { id: actor.id, email: actor.email, role: actor.role } : null,
      automatic: Boolean(options.automatic),
      tables: backupTables,
    },
    data,
  };

  const fileName = buildBackupName(createdAt, options);
  const filePath = path.join(backupDir, fileName);
  const content = JSON.stringify(payload, null, 2);
  await fs.writeFile(filePath, content, "utf8");

  if (options.automatic) {
    await pruneAutomaticBackups();
  }

  return {
    fileName,
    createdAt: createdAt.toISOString(),
    sizeBytes: Buffer.byteLength(content, "utf8"),
  };
}

export async function uploadBackup({ fileName, content, actor = null }) {
  await ensureBackupDir();

  if (typeof content !== "string" || content.length === 0) {
    throw new Error("Backup content is empty");
  }

  if (Buffer.byteLength(content, "utf8") > 20 * 1024 * 1024) {
    throw new Error("Backup file is too large");
  }

  const parsed = JSON.parse(content);
  const parsedBackup = validateBackupPayload(parsed);

  let safeName = normalizeBackupFileName(fileName);
  assertBackupFileName(safeName);
  try {
    await fs.access(path.join(backupDir, safeName));
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    safeName = safeName.replace(/\.json$/i, `_${timestamp}.json`);
  } catch {
    // File name is free.
  }
  const filePath = path.join(backupDir, safeName);
  const payload = {
    ...parsedBackup,
    meta: {
      ...parsedBackup.meta,
      uploadedAt: new Date().toISOString(),
      uploadedBy: actor ? { id: actor.id, email: actor.email, role: actor.role } : null,
      automatic: false,
    },
  };
  const normalizedContent = JSON.stringify(payload, null, 2);
  await fs.writeFile(filePath, normalizedContent, { encoding: "utf8", flag: "wx" });

  return {
    fileName: safeName,
    createdAt: payload.meta.uploadedAt,
    sizeBytes: Buffer.byteLength(normalizedContent, "utf8"),
  };
}

export async function listBackups() {
  await ensureBackupDir();

  const entries = await fs.readdir(backupDir, { withFileTypes: true });
  const backups = await Promise.all(
    entries
      .filter((entry) => entry.isFile() && /^helpdesk_(?:auto_)?backup_.*\.json$/.test(entry.name))
      .map(async (entry) => {
        const filePath = path.join(backupDir, entry.name);
        const stats = await fs.stat(filePath);
        let automatic = entry.name.startsWith("helpdesk_auto_backup_");
        try {
          const payload = await readBackupPayload(filePath);
          automatic = Boolean(payload.meta?.automatic);
        } catch {
          // Keep listing existing files even if a file is later found invalid during restore.
        }
        return {
          fileName: entry.name,
          createdAt: stats.mtime.toISOString(),
          updatedAt: stats.mtime.toISOString(),
          sizeBytes: stats.size,
          automatic,
        };
      })
  );

  return backups.sort((left, right) => new Date(right.updatedAt) - new Date(left.updatedAt));
}

export async function getBackupPath(fileName) {
  assertBackupFileName(fileName);
  await ensureBackupDir();

  const filePath = path.resolve(backupDir, fileName);
  const resolvedDir = path.resolve(backupDir);
  if (!filePath.startsWith(resolvedDir + path.sep)) {
    throw new Error("Invalid backup path");
  }

  await fs.access(filePath);
  return filePath;
}

export async function deleteBackup(fileName) {
  const filePath = await getBackupPath(fileName);
  await fs.unlink(filePath);
}

export async function restoreBackup(fileName) {
  const filePath = await getBackupPath(fileName);
  const payload = await readBackupPayload(filePath);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query(`TRUNCATE ${[...backupTables, ...sessionTables].join(", ")} RESTART IDENTITY`);

    for (const tableName of backupTables) {
      const rows = payload.data[tableName] || [];
      for (const row of rows) {
        const columns = insertColumnsByTable[tableName].filter((column) => row[column] !== undefined);
        const placeholders = columns.map((_, index) => `$${index + 1}`).join(", ");
        const quotedColumns = columns.map((column) => `"${column}"`).join(", ");
        await client.query(
          `INSERT INTO ${tableName} (${quotedColumns}) VALUES (${placeholders})`,
          columns.map((column) => row[column])
        );
      }
    }

    for (const tableName of serialIdTables) {
      await client.query(`
        SELECT setval(pg_get_serial_sequence($1, 'id'), COALESCE((SELECT MAX(id) FROM ${tableName}), 1), true)
        WHERE pg_get_serial_sequence($1, 'id') IS NOT NULL
      `, [tableName]);
    }

    await client.query("COMMIT");
    return {
      fileName,
      restoredAt: new Date().toISOString(),
      tables: backupTables,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function ensureBackupSettingsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS backup_settings (
      id INTEGER PRIMARY KEY DEFAULT 1,
      enabled BOOLEAN NOT NULL DEFAULT FALSE,
      interval_minutes INTEGER NOT NULL DEFAULT 1440,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT backup_settings_singleton CHECK (id = 1)
    );

    INSERT INTO backup_settings (id, enabled, interval_minutes)
    VALUES (1, FALSE, 1440)
    ON CONFLICT (id) DO NOTHING;
  `);
}

export async function getBackupSettings() {
  await ensureBackupSettingsTable();
  const result = await pool.query(
    "SELECT enabled, interval_minutes, updated_at FROM backup_settings WHERE id = 1"
  );
  const row = result.rows[0];
  return {
    enabled: row?.enabled ?? DEFAULT_BACKUP_SETTINGS.enabled,
    intervalMinutes: row?.interval_minutes ?? DEFAULT_BACKUP_SETTINGS.intervalMinutes,
    updatedAt: row?.updated_at ?? null,
  };
}

export async function updateBackupSettings({ enabled, intervalMinutes }) {
  await ensureBackupSettingsTable();
  const normalizedInterval = Math.min(10080, Math.max(5, Number(intervalMinutes) || 1440));
  const result = await pool.query(
    `UPDATE backup_settings
     SET enabled = $1,
         interval_minutes = $2,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = 1
     RETURNING enabled, interval_minutes, updated_at`,
    [Boolean(enabled), normalizedInterval]
  );
  const row = result.rows[0];
  return {
    enabled: row.enabled,
    intervalMinutes: row.interval_minutes,
    updatedAt: row.updated_at,
  };
}
