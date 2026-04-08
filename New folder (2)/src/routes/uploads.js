const express = require("express");
const multer = require("multer");

const { asyncHandler } = require("../middleware/async-handler");
const { requireAuth, requireRole } = require("../middleware/auth");
const { uploadPublicAsset } = require("../utils/storage");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

const uploadsRouter = express.Router();

uploadsRouter.post(
  "/image",
  requireAuth,
  requireRole("admin"),
  upload.single("image"),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        error: {
          code: "IMAGE_REQUIRED",
          message: "Image upload is required."
        }
      });
    }

    const uploaded = await uploadPublicAsset(req.app.locals.supabase.admin.storage, "book-images", "inline", req.file);
    res.status(201).json({
      data: {
        url: uploaded.url
      }
    });
  })
);

module.exports = {
  uploadsRouter
};
