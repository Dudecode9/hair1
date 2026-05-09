import { createBackup, getBackupSettings } from "./backupService.js";
import { logger } from "../utils/logger.js";

let timer = null;

export async function refreshBackupScheduler() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }

  const settings = await getBackupSettings();
  if (!settings.enabled) {
    return settings;
  }

  const intervalMs = settings.intervalMinutes * 60 * 1000;
  timer = setInterval(() => {
    createBackup({ id: null, email: "system", role: "system" }, { automatic: true }).catch((error) => {
      logger.error("backup.scheduler.failed", {
        errorMessage: error.message,
        stack: process.env.NODE_ENV === "development" ? error.stack : null,
      });
    });
  }, intervalMs);

  return settings;
}

export async function startBackupScheduler() {
  try {
    await refreshBackupScheduler();
  } catch (error) {
    logger.error("backup.scheduler.start_failed", {
      errorMessage: error.message,
      stack: process.env.NODE_ENV === "development" ? error.stack : null,
    });
  }
}

export function stopBackupScheduler() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
