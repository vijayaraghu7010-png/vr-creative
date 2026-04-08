const dotenv = require("dotenv");

let isLoaded = false;

function ensureDotEnvLoaded() {
  if (!isLoaded) {
    dotenv.config();
    isLoaded = true;
  }
}

function loadEnv(overrides = {}) {
  ensureDotEnvLoaded();

  const merged = {
    NODE_ENV: process.env.NODE_ENV || "development",
    APP_URL: process.env.APP_URL || "http://localhost:3000",
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    SUPABASE_JWKS_URL: process.env.SUPABASE_JWKS_URL,
    ...overrides
  };

  const missing = [
    "SUPABASE_URL",
    "SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY"
  ].filter((key) => !merged[key]);

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  merged.SUPABASE_JWKS_URL =
    merged.SUPABASE_JWKS_URL ||
    `${merged.SUPABASE_URL.replace(/\/$/, "")}/auth/v1/.well-known/jwks.json`;
  merged.SUPABASE_ISSUER = `${merged.SUPABASE_URL.replace(/\/$/, "")}/auth/v1`;

  return merged;
}

module.exports = {
  loadEnv
};
