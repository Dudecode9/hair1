import express from "express";
import {
  createArticle,
  deleteArticle,
  fetchKnowledgeArticle,
  fetchKnowledgeArticles,
  updateArticle,
} from "../controllers/knowledgeController.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireRole } from "../middleware/requireRole.js";
import { validate } from "../middleware/validate.js";
import {
  createKnowledgeArticleSchema,
  knowledgeIdSchema,
  knowledgeListQuerySchema,
  updateKnowledgeArticleSchema,
} from "../schemas/knowledgeSchemas.js";

const router = express.Router();

router.get("/", validate(knowledgeListQuerySchema), fetchKnowledgeArticles);
router.get("/:id", validate(knowledgeIdSchema), fetchKnowledgeArticle);
router.post("/", authenticate, requireRole("admin", "director"), validate(createKnowledgeArticleSchema), createArticle);
router.put("/:id", authenticate, requireRole("admin", "director"), validate(updateKnowledgeArticleSchema), updateArticle);
router.delete("/:id", authenticate, requireRole("admin", "director"), validate(knowledgeIdSchema), deleteArticle);

export default router;
