const { z } = require("zod");

const bookContentBlockSchema = z.object({
  id: z.string().uuid().optional(),
  block_type: z.enum(["text", "image", "heading"]),
  content: z.string().trim().max(20000).optional().nullable(),
  asset_url: z.string().url().optional().nullable(),
  sort_order: z.number().int().min(0),
  meta: z.record(z.any()).optional().default({})
});

const bookPayloadSchema = z.object({
  title: z.string().trim().min(1).max(200),
  author: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(5000),
  categories: z.array(z.string().trim().min(1).max(60)).default([]),
  content_blocks: z.array(bookContentBlockSchema).default([]),
  cover_url: z.string().url().optional().nullable(),
  file_url: z.string().url().optional().nullable()
});

const bookListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(24).default(12),
  search: z.string().trim().max(120).optional().default(""),
  category: z.string().trim().max(80).optional().default("")
});

const progressSchema = z.object({
  progress: z.number().min(0).max(100)
});

module.exports = {
  bookContentBlockSchema,
  bookPayloadSchema,
  bookListQuerySchema,
  progressSchema
};
