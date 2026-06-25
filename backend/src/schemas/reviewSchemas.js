import { z } from "zod";

const reviewId = z.coerce.number().int().positive();
const reviewStatus = z.enum(["pending", "approved", "rejected"]);
const httpUrl = z.string().trim().max(2000).url().refine((value) => value.startsWith("http://") || value.startsWith("https://"), {
  message: "URL должен начинаться с http:// или https://",
});

export const createReviewSchema = z.object({
  body: z.object({
    authorName: z.string().trim().min(2).max(120),
    serviceId: z.coerce.number().int().positive(),
    text: z.string().trim().min(1).max(2000),
  }).strict(),
  params: z.object({}),
  query: z.object({}),
});

export const reviewListQuerySchema = z.object({
  body: z.object({}).optional(),
  params: z.object({}),
  query: z.object({
    status: reviewStatus.optional(),
  }).strict(),
});

export const reviewIdSchema = z.object({
  body: z.object({}).optional(),
  params: z.object({
    id: reviewId,
  }),
  query: z.object({}),
});

export const updateReviewStatusSchema = z.object({
  body: z.object({
    status: reviewStatus.refine((value) => value !== "pending", {
      message: "Нельзя перевести отзыв обратно в pending",
    }),
  }).strict(),
  params: z.object({
    id: reviewId,
  }),
  query: z.object({}),
});

export const updateReviewPhotoSchema = z.object({
  body: z.object({
    photoUrl: httpUrl.nullable().optional(),
  }).strict(),
  params: z.object({
    id: reviewId,
  }),
  query: z.object({}),
});

export const publicReviewListSchema = z.object({
  body: z.object({}).optional(),
  params: z.object({}),
  query: z.object({}),
});
