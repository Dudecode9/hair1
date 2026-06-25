import express from "express";
import {
  createDirectorService,
  deleteDirectorService,
  fetchDirectorServices,
  fetchPublicServices,
  updateDirectorService,
} from "../controllers/serviceController.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireRole } from "../middleware/requireRole.js";
import { validate } from "../middleware/validate.js";
import {
  createServiceSchema,
  directorServiceListSchema,
  publicServiceListSchema,
  serviceIdSchema,
  updateServiceSchema,
} from "../schemas/serviceSchemas.js";

const router = express.Router();

router.get("/", validate(publicServiceListSchema), fetchPublicServices);
router.get(
  "/manage",
  authenticate,
  requireRole("director"),
  validate(directorServiceListSchema),
  fetchDirectorServices
);
router.post(
  "/manage",
  authenticate,
  requireRole("director"),
  validate(createServiceSchema),
  createDirectorService
);
router.put(
  "/manage/:id",
  authenticate,
  requireRole("director"),
  validate(updateServiceSchema),
  updateDirectorService
);
router.delete(
  "/manage/:id",
  authenticate,
  requireRole("director"),
  validate(serviceIdSchema),
  deleteDirectorService
);

export default router;
