import path from "path";
import {
  createBackup,
  deleteBackup,
  getBackupPath,
  getBackupSettings,
  listBackups,
  restoreBackup,
  updateBackupSettings,
  uploadBackup,
} from "../services/backupService.js";
import { refreshBackupScheduler } from "../services/backupScheduler.js";
import { createAuditLog } from "../services/auditLogService.js";
import { getRequestMeta } from "../utils/requestContext.js";
import { verifyDirectorCredentials } from "../services/directorService.js";

export async function fetchBackups(req, res) {
  try {
    const backups = await listBackups();
    res.json({ success: true, backups });
  } catch {
    res.status(500).json({ success: false, message: "Failed to load backups" });
  }
}

export async function createDirectorBackup(req, res) {
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const backup = await createBackup(req.user);
    await createAuditLog({
      category: "audit",
      eventType: "backup.created",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "backup",
      targetId: backup.fileName,
      status: "success",
      message: `Backup ${backup.fileName} created`,
      ip,
      userAgent,
      metadata: { sizeBytes: backup.sizeBytes },
    });
    res.json({ success: true, backup });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || "Failed to create backup" });
  }
}

export async function uploadDirectorBackup(req, res) {
  const { fileName, content } = req.validated?.body || req.body || {};
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const backup = await uploadBackup({ fileName, content, actor: req.user });
    await createAuditLog({
      category: "audit",
      eventType: "backup.uploaded",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "backup",
      targetId: backup.fileName,
      status: "success",
      message: `Backup ${backup.fileName} uploaded`,
      ip,
      userAgent,
      metadata: { sizeBytes: backup.sizeBytes },
    });
    res.json({ success: true, backup });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message || "Failed to upload backup" });
  }
}

export async function downloadBackup(req, res) {
  try {
    const { fileName } = req.validated?.params || req.params;
    const filePath = await getBackupPath(fileName);
    res.download(filePath, path.basename(filePath));
  } catch {
    res.status(404).json({ success: false, message: "Backup not found" });
  }
}

export async function removeBackup(req, res) {
  const { ip, userAgent } = getRequestMeta(req);
  const { fileName } = req.validated?.params || req.params;

  try {
    await deleteBackup(fileName);
    await createAuditLog({
      category: "audit",
      eventType: "backup.deleted",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "backup",
      targetId: fileName,
      status: "success",
      message: `Backup ${fileName} deleted`,
      ip,
      userAgent,
    });
    res.json({ success: true });
  } catch {
    res.status(404).json({ success: false, message: "Backup not found" });
  }
}

export async function restoreDirectorBackup(req, res) {
  const { ip, userAgent } = getRequestMeta(req);
  const { fileName } = req.validated?.params || req.params;
  const { password } = req.validated?.body || req.body || {};

  try {
    const verifiedDirector = await verifyDirectorCredentials(req.user?.email, password);
    if (!verifiedDirector) {
      await createAuditLog({
        category: "security",
        eventType: "backup.restore.reauth.failed",
        actorUserId: req.user?.id,
        actorEmail: req.user?.email,
        actorRole: req.user?.role,
        targetType: "backup",
        targetId: fileName,
        status: "failed",
        message: `Backup ${fileName} restore re-authentication failed`,
        ip,
        userAgent,
      }).catch(() => {});
      return res.status(403).json({ success: false, message: "Director password is required" });
    }

    const result = await restoreBackup(fileName);
    await createAuditLog({
      category: "audit",
      eventType: "backup.restored",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "backup",
      targetId: fileName,
      status: "success",
      message: `Backup ${fileName} restored`,
      ip,
      userAgent,
      metadata: { tables: result.tables },
    });
    res.json({ success: true, restore: result });
  } catch (err) {
    await createAuditLog({
      category: "audit",
      eventType: "backup.restore.failed",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "backup",
      targetId: fileName,
      status: "failed",
      message: `Backup ${fileName} restore failed`,
      ip,
      userAgent,
      metadata: { error: err.message },
    }).catch(() => {});
    res.status(400).json({ success: false, message: err.message || "Failed to restore backup" });
  }
}

export async function fetchBackupSettings(req, res) {
  try {
    const settings = await getBackupSettings();
    res.json({ success: true, settings });
  } catch {
    res.status(500).json({ success: false, message: "Failed to load backup settings" });
  }
}

export async function changeBackupSettings(req, res) {
  const { enabled, intervalMinutes } = req.validated?.body || req.body || {};
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const settings = await updateBackupSettings({ enabled, intervalMinutes });
    await refreshBackupScheduler();
    await createAuditLog({
      category: "audit",
      eventType: "backup.settings.changed",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "backup_settings",
      targetId: "1",
      status: "success",
      message: `Backup settings changed: enabled=${settings.enabled}, interval=${settings.intervalMinutes}`,
      ip,
      userAgent,
      metadata: settings,
    });
    res.json({ success: true, settings });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message || "Failed to update backup settings" });
  }
}
