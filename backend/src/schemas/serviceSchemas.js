import { z } from "zod";

const serviceId = z.coerce.number().int().positive();
const name = z.string().trim().min(2).max(160);
const description = z.string().trim().max(2000).nullable().optional();
const price = z.coerce.number().min(0).max(99999999).nullable().optional();
const sortOrder = z.coerce.number().int().min(0).max(100000).optional();

export const publicServiceListSchema = z.object({
  body: z.object({}).optional(),
  params: z.object({}),
  query: z.object({}),
});

export const directorServiceListSchema = z.object({
  body: z.object({}).optional(),
  params: z.object({}),
  query: z.object({
    includeInactive: z.enum(["true", "false"]).optional(),
  }).strict(),
});

export const createServiceSchema = z.object({
  body: z.object({
    name,
    description,
    price,
    sortOrder,
  }).strict(),
  params: z.object({}),
  query: z.object({}),
});

export const updateServiceSchema = z.object({
  body: z.object({
    name: name.optional(),
    description,
    price,
    isActive: z.boolean().optional(),
    sortOrder,
  }).strict().refine((body) => Object.keys(body).length > 0, {
    message: "At least one service field is required",
  }),
  params: z.object({
    id: serviceId,
  }),
  query: z.object({}),
});

export const serviceIdSchema = z.object({
  body: z.object({}).optional(),
  params: z.object({
    id: serviceId,
  }),
  query: z.object({}),
});
