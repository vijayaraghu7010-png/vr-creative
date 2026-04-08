const express = require("express");
const multer = require("multer");

const { asyncHandler } = require("../middleware/async-handler");
const { requireAuth, requireRole } = require("../middleware/auth");
const { parseJsonField } = require("../utils/parse-json");
const { bookListQuerySchema, bookPayloadSchema } = require("../validation/books");
const { createBook, deleteBook, getBookDetail, listBooks, updateBook } = require("../services/books");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024
  }
});

const booksRouter = express.Router();

function normalizeBookPayload(req) {
  const rawPayload = {
    ...req.body,
    categories: parseJsonField(req.body.categories, [], "categories"),
    content_blocks: parseJsonField(req.body.content_blocks, [], "content_blocks")
  };

  return bookPayloadSchema.parse(rawPayload);
}

function extractFiles(req) {
  return {
    cover: req.files && req.files.cover ? req.files.cover[0] : null,
    file: req.files && req.files.file ? req.files.file[0] : null
  };
}

booksRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const query = bookListQuerySchema.parse(req.query);
    const result = await listBooks(req.app.locals.supabase.admin, query);
    res.json(result);
  })
);

booksRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const book = await getBookDetail(req.app.locals.supabase.admin, req.params.id);
    res.json({ data: book });
  })
);

booksRouter.post(
  "/",
  requireAuth,
  requireRole("admin"),
  upload.fields([
    { name: "cover", maxCount: 1 },
    { name: "file", maxCount: 1 }
  ]),
  asyncHandler(async (req, res) => {
    const payload = normalizeBookPayload(req);
    const book = await createBook(req.app.locals.supabase.admin, payload, extractFiles(req));
    res.status(201).json({ data: book });
  })
);

booksRouter.put(
  "/:id",
  requireAuth,
  requireRole("admin"),
  upload.fields([
    { name: "cover", maxCount: 1 },
    { name: "file", maxCount: 1 }
  ]),
  asyncHandler(async (req, res) => {
    const payload = normalizeBookPayload(req);
    const book = await updateBook(req.app.locals.supabase.admin, req.params.id, payload, extractFiles(req));
    res.json({ data: book });
  })
);

booksRouter.delete(
  "/:id",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    await deleteBook(req.app.locals.supabase.admin, req.params.id);
    res.json({ message: "Book deleted." });
  })
);

module.exports = {
  booksRouter
};
