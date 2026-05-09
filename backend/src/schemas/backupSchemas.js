import { z } from "zod";

const backupFileName = z.string().trim().regex(
  /^helpdesk_(?:auto_)?backup_[\w.-]+\.json$/,
  "Invalid backup file name"
);

export const backupFileParamSchema = z.object({
  body: z.object({}).optional(),
  params: z.object({
    fileName: backupFileName,
  }),
  query: z.object({}),
});

export const uploadBackupSchema = z.object({
  body: z.object({
    fileName: z.string().trim().min(1).max(255),
    content: z.string().min(1).max(20 * 1024 * 1024),
  }).strict(),
  params: z.object({}),
  query: z.object({}),
});

export const restoreBackupSchema = z.object({
  body: z.object({
    password: z.string().min(8).max(72),
    confirmation: z.literal("RESTORE"),
  }).strict(),
  params: z.object({
    fileName: backupFileName,
  }),
  query: z.object({}),
});

export const backupSettingsSchema = z.object({
  body: z.object({
    enabled: z.boolean(),
    intervalMinutes: z.coerce.number().int().min(5).max(10080),
  }).strict(),
  params: z.object({}),
  query: z.object({}),
});
