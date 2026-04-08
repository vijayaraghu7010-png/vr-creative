const express = require("express");

const { asyncHandler } = require("../middleware/async-handler");
const { requireAuth } = require("../middleware/auth");
const { ApiError } = require("../lib/api-error");
const { progressSchema } = require("../validation/books");

const readingProgressRouter = express.Router();

readingProgressRouter.get(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { data, error } = await req.app.locals.supabase.admin
      .from("reading_progress")
      .select("user_id,book_id,progress,updated_at")
      .eq("user_id", req.auth.user.id)
      .order("updated_at", { ascending: false });

    if (error) {
      throw new ApiError(500, "READING_PROGRESS_LIST_FAILED", error.message);
    }

    res.json({ data: data || [] });
  })
);

readingProgressRouter.get(
  "/:bookId",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { data, error } = await req.app.locals.supabase.admin
      .from("reading_progress")
      .select("user_id,book_id,progress,updated_at")
      .eq("user_id", req.auth.user.id)
      .eq("book_id", req.params.bookId)
      .maybeSingle();

    if (error) {
      throw new ApiError(500, "READING_PROGRESS_FETCH_FAILED", error.message);
    }

    res.json({
      data: data || {
        user_id: req.auth.user.id,
        book_id: req.params.bookId,
        progress: 0
      }
    });
  })
);

readingProgressRouter.put(
  "/:bookId",
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = progressSchema.parse(req.body);

    const { data, error } = await req.app.locals.supabase.admin
      .from("reading_progress")
      .upsert(
        {
          user_id: req.auth.user.id,
          book_id: req.params.bookId,
          progress: body.progress,
          updated_at: new Date().toISOString()
        },
        {
          onConflict: "user_id,book_id"
        }
      )
      .select("user_id,book_id,progress,updated_at")
      .single();

    if (error) {
      throw new ApiError(500, "READING_PROGRESS_SAVE_FAILED", error.message);
    }

    res.json({ data });
  })
);

module.exports = {
  readingProgressRouter
};
