import express from "express";
import rateLimit from "express-rate-limit";
import {
  fetchPublicReviews,
  submitReview,
} from "../controllers/reviewController.js";
import { createRateLimitHandler } from "../middleware/rateLimitLogger.js";
import { validate } from "../middleware/validate.js";
import {
  createReviewSchema,
  publicReviewListSchema,
} from "../schemas/reviewSchemas.js";

const router = express.Router();

const submitReviewLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createRateLimitHandler("Слишком много отзывов. Попробуйте позже."),
});

router.get("/", validate(publicReviewListSchema), fetchPublicReviews);
router.post("/", submitReviewLimiter, validate(createReviewSchema), submitReview);

export default router;
