import {
  createKnowledgeArticle,
  getKnowledgeArticleById,
  hideKnowledgeArticle,
  listKnowledgeArticles,
  updateKnowledgeArticle,
} from "../services/knowledgeService.js";
import { createAuditLog } from "../services/auditLogService.js";
import { getRequestMeta } from "../utils/requestContext.js";

export async function fetchKnowledgeArticles(req, res) {
  try {
    const articles = await listKnowledgeArticles(req.validated?.query || req.query);
    res.json({ success: true, articles });
  } catch {
    res.status(500).json({ success: false, message: "Failed to load knowledge articles" });
  }
}

export async function fetchKnowledgeArticle(req, res) {
  try {
    const { id } = req.validated?.params || req.params;
    const article = await getKnowledgeArticleById(id);
    if (!article) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    res.json({ success: true, article });
  } catch {
    res.status(500).json({ success: false, message: "Failed to load knowledge article" });
  }
}

export async function createArticle(req, res) {
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const article = await createKnowledgeArticle(req.validated?.body || req.body);
    await createAuditLog({
      category: "audit",
      eventType: "knowledge.created",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "knowledge_article",
      targetId: String(article.id),
      status: "success",
      message: `Knowledge article ${article.id} created`,
      ip,
      userAgent,
    });
    res.status(201).json({ success: true, article });
  } catch {
    res.status(500).json({ success: false, message: "Failed to create knowledge article" });
  }
}

export async function updateArticle(req, res) {
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const { id } = req.validated?.params || req.params;
    const article = await updateKnowledgeArticle(id, req.validated?.body || req.body);
    if (!article) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    await createAuditLog({
      category: "audit",
      eventType: "knowledge.updated",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "knowledge_article",
      targetId: String(article.id),
      status: "success",
      message: `Knowledge article ${article.id} updated`,
      ip,
      userAgent,
    });
    res.json({ success: true, article });
  } catch {
    res.status(500).json({ success: false, message: "Failed to update knowledge article" });
  }
}

export async function deleteArticle(req, res) {
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const { id } = req.validated?.params || req.params;
    const article = await hideKnowledgeArticle(id);
    if (!article) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    await createAuditLog({
      category: "audit",
      eventType: "knowledge.hidden",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "knowledge_article",
      targetId: String(article.id),
      status: "success",
      message: `Knowledge article ${article.id} hidden`,
      ip,
      userAgent,
    });
    res.json({ success: true, article });
  } catch {
    res.status(500).json({ success: false, message: "Failed to hide knowledge article" });
  }
}
