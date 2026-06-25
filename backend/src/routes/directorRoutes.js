import express from "express";
import {
  directorRegister,
  changeDirectorPassword,
  applyCategoryPriority,
  changeCategoryPriority,
  changeTicketPriority,
  fetchCategoryPriorities,
  specialistPerformance,
} from "../controllers/directorController.js";
import {
  getAuditTrail,
  getOnlineUsers,
} from "../controllers/monitorController.js";
import {
  changeBackupSettings,
  createDirectorBackup,
  downloadBackup,
  fetchBackups,
  fetchBackupSettings,
  removeBackup,
  restoreDirectorBackup,
  uploadDirectorBackup,
} from "../controllers/backupController.js";
import {
  changeReviewPhoto,
  changeReviewStatus,
  fetchDirectorReviews,
} from "../controllers/reviewController.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireRole } from "../middleware/requireRole.js";
import { validate } from "../middleware/validate.js";
import {
  adminMutationSchema,
  updateDirectorPasswordSchema,
} from "../schemas/authSchemas.js";
import { auditLogQuerySchema } from "../schemas/monitorSchemas.js";
import {
  backupFileParamSchema,
  backupSettingsSchema,
  restoreBackupSchema,
  uploadBackupSchema,
} from "../schemas/backupSchemas.js";
import {
  updateCategoryPrioritySchema,
  updateTicketPrioritySchema,
} from "../schemas/ticketSchemas.js";
import {
  reviewListQuerySchema,
  updateReviewPhotoSchema,
  updateReviewStatusSchema,
} from "../schemas/reviewSchemas.js";

const router = express.Router();

router.use(authenticate, requireRole("director"));

router.post("/register", validate(adminMutationSchema), directorRegister);
router.post("/update-password", validate(updateDirectorPasswordSchema), changeDirectorPassword);
router.get("/online-users", getOnlineUsers);
router.get("/audit-logs", validate(auditLogQuerySchema), getAuditTrail);
router.get("/specialist-performance", specialistPerformance);
router.get("/category-priorities", fetchCategoryPriorities);
router.put("/category-priorities/:category", validate(updateCategoryPrioritySchema), changeCategoryPriority);
router.post("/category-priorities/:category/apply", validate(updateCategoryPrioritySchema), applyCategoryPriority);
router.patch("/tickets/:id/priority", validate(updateTicketPrioritySchema), changeTicketPriority);
router.get("/reviews", validate(reviewListQuerySchema), fetchDirectorReviews);
router.patch("/reviews/:id/status", validate(updateReviewStatusSchema), changeReviewStatus);
router.patch("/reviews/:id/photo", validate(updateReviewPhotoSchema), changeReviewPhoto);
router.get("/backups", fetchBackups);
router.post("/backups", createDirectorBackup);
router.post("/backups/upload", validate(uploadBackupSchema), uploadDirectorBackup);
router.get("/backups/settings", fetchBackupSettings);
router.put("/backups/settings", validate(backupSettingsSchema), changeBackupSettings);
router.get("/backups/:fileName/download", validate(backupFileParamSchema), downloadBackup);
router.post("/backups/:fileName/restore", validate(restoreBackupSchema), restoreDirectorBackup);
router.delete("/backups/:fileName", validate(backupFileParamSchema), removeBackup);

export default router;
