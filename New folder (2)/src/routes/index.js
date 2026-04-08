const express = require("express");

const { authRouter } = require("./auth");
const { booksRouter } = require("./books");
const { readingProgressRouter } = require("./reading-progress");
const { uploadsRouter } = require("./uploads");

const apiRouter = express.Router();

apiRouter.get("/config", (req, res) => {
  const { APP_URL, SUPABASE_URL, SUPABASE_ANON_KEY } = req.app.locals.env;

  res.json({
    appUrl: APP_URL,
    supabaseUrl: SUPABASE_URL,
    supabaseAnonKey: SUPABASE_ANON_KEY
  });
});

apiRouter.use("/auth", authRouter);
apiRouter.use("/books", booksRouter);
apiRouter.use("/reading-progress", readingProgressRouter);
apiRouter.use("/uploads", uploadsRouter);

module.exports = {
  apiRouter
};
