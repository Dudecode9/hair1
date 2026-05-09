import { z } from "zod";

const idSchema = z.coerce.number().int().positive();
const textField = (max) => z.string().trim().min(1).max(max);
const optionalTextField = (max) => z.string().trim().max(max).optional().nullable();

export const knowledgeListQuerySchema = z.object({
  body: z.object({}).optional(),
  params: z.object({}),
  query: z.object({
    category: z.string().trim().min(1).max(100).optional(),
    search: z.string().trim().min(1).max(120).optional(),
  }).strict(),
});

export const knowledgeIdSchema = z.object({
  body: z.object({}).optional(),
  params: z.object({
    id: idSchema,
  }),
  query: z.object({}),
});

export const createKnowledgeArticleSchema = z.object({
  body: z.object({
    title: textField(255),
    category: textField(100).default("general"),
    authorName: optionalTextField(255),
    author_name: optionalTextField(255),
    content: textField(10000),
  }).strict(),
  params: z.object({}),
  query: z.object({}),
});

export const updateKnowledgeArticleSchema = z.object({
  body: z.object({
    title: textField(255).optional(),
    category: textField(100).optional(),
    authorName: optionalTextField(255),
    author_name: optionalTextField(255),
    content: textField(10000).optional(),
  }).strict().refine((body) => Object.keys(body).length > 0, {
    message: "At least one article field is required",
  }),
  params: z.object({
    id: idSchema,
  }),
  query: z.object({}),
});
