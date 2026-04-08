const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const { loadEnv } = require("./config/env");
const { createAdminClient, createAnonClient } = require("./lib/supabase");
const { verifySupabaseAccessToken } = require("./lib/auth");
const { apiRouter } = require("./routes");
const { errorHandler, notFoundHandler } = require("./middleware/errors");

function createApp(options = {}) {
  const env = loadEnv(options.env);
  const app = express();

  app.locals.env = env;
  app.locals.supabase = {
    admin: options.adminClient || createAdminClient(env),
    createAnonClient: options.createAnonClient || (() => createAnonClient(env))
  };
  app.locals.verifyAccessToken = options.verifyAccessToken || ((token) => verifySupabaseAccessToken(token, env));

  app.use(
    cors({
      origin: true,
      credentials: true
    })
  );
  app.use(
    helmet({
      crossOriginResourcePolicy: false
    })
  );
  app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));
  app.use(express.json({ limit: "5mb" }));
  app.use(express.urlencoded({ extended: true, limit: "5mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      environment: env.NODE_ENV
    });
  });

  app.use("/api", apiRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = {
  createApp
};
