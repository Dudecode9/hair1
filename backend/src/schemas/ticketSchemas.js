import { z } from "zod";

const ticketCategorySchema = z.enum(["access", "software", "hardware", "network", "services", "other"]);
const ticketPrioritySchema = z.enum(["low", "medium", "high", "critical"]);

export const submitTicketSchema = z.object({
  body: z.object({
    email: z.string().trim().email().max(255).optional(),
    clientName: z.string().trim().min(2).max(120),
    phone: z.string().trim().min(5).max(30),
    serviceId: z.coerce.number().int().positive(),
    message: z.string().trim().min(1).max(1000).optional(),
    category: ticketCategorySchema.default("other"),
  }),
  params: z.object({}),
  query: z.object({}),
});

export const ticketIdSchema = z.object({
  body: z.object({}).passthrough().optional(),
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}),
});

export const updateOrderSchema = z.object({
  body: z.object({
    appointmentAt: z.string().trim().optional().nullable(),
    price: z.coerce.number().min(0).max(99999999).optional().nullable(),
    adminNote: z.string().trim().max(1000).optional().nullable(),
  }),
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}),
});

export const updateTicketPrioritySchema = z.object({
  body: z.object({
    priority: ticketPrioritySchema,
  }),
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}),
});

export const updateCategoryPrioritySchema = z.object({
  body: z.object({
    priority: ticketPrioritySchema,
  }),
  params: z.object({
    category: ticketCategorySchema,
  }),
  query: z.object({}),
});

export const ticketListQuerySchema = z.object({
  body: z.object({}).optional(),
  params: z.object({}),
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    pageSize: z.coerce.number().int().positive().max(100).optional(),
    email: z.string().trim().max(255).optional(),
    status: z.enum(["active", "in_progress"]).optional(),
    category: ticketCategorySchema.optional(),
    priority: ticketPrioritySchema.optional(),
    dateFrom: z.string().trim().optional(),
    dateTo: z.string().trim().optional(),
  }),
});
