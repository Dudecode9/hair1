import { createAuditLog } from "../services/auditLogService.js";
import {
  createReview,
  listPublicReviews,
  listReviews,
  updateReviewPhoto,
  updateReviewStatus,
} from "../services/reviewService.js";
import { getRequestMeta } from "../utils/requestContext.js";

function sendReviewError(res, error, fallbackMessage) {
  const status = error.statusCode || 500;
  res.status(status).json({
    success: false,
    message: error.statusCode ? error.message : fallbackMessage,
    code: error.code || undefined,
  });
}

export async function fetchPublicReviews(req, res) {
  try {
    const reviews = await listPublicReviews();
    res.json({ success: true, reviews });
  } catch {
    res.status(500).json({ success: false, message: "Не удалось загрузить отзывы" });
  }
}

export async function fetchDirectorReviews(req, res) {
  try {
    const reviews = await listReviews(req.validated?.query || req.query);
    res.json({ success: true, reviews });
  } catch {
    res.status(500).json({ success: false, message: "Не удалось загрузить отзывы" });
  }
}

export async function submitReview(req, res) {
  const { authorName, serviceId, text } = req.validated?.body || req.body;
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const review = await createReview({ authorName, serviceId, text });
    await createAuditLog({
      category: "audit",
      eventType: "review.created",
      targetType: "review",
      targetId: String(review.id),
      status: "success",
      message: `Review ${review.id} created`,
      ip,
      userAgent,
      metadata: {
        serviceId: review.service_id,
        serviceName: review.service_name,
      },
    });
    res.status(201).json({ success: true, review });
  } catch (error) {
    sendReviewError(res, error, "Не удалось отправить отзыв");
  }
}

export async function changeReviewStatus(req, res) {
  const { id } = req.validated?.params || req.params;
  const { status } = req.validated?.body || req.body;
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const review = await updateReviewStatus(id, status, req.user?.id || null);
    await createAuditLog({
      category: "audit",
      eventType: `review.${status}`,
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "review",
      targetId: String(review.id),
      status: "success",
      message: `Review ${review.id} marked as ${status}`,
      ip,
      userAgent,
    });
    res.json({ success: true, review });
  } catch (error) {
    sendReviewError(res, error, "Не удалось изменить статус отзыва");
  }
}

export async function changeReviewPhoto(req, res) {
  const { id } = req.validated?.params || req.params;
  const { photoUrl } = req.validated?.body || req.body;
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const review = await updateReviewPhoto(id, photoUrl ?? null);
    await createAuditLog({
      category: "audit",
      eventType: "review.photo.changed",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "review",
      targetId: String(review.id),
      status: "success",
      message: `Review ${review.id} photo updated`,
      ip,
      userAgent,
      metadata: { photoUrl: review.photo_url },
    });
    res.json({ success: true, review });
  } catch (error) {
    sendReviewError(res, error, "Не удалось изменить фото отзыва");
  }
}
