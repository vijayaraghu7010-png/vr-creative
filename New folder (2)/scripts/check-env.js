const { loadEnv } = require("../src/config/env");

try {
  const env = loadEnv();
  console.log("Environment looks good.");
  console.log(
    JSON.stringify(
      {
        NODE_ENV: env.NODE_ENV,
        APP_URL: env.APP_URL,
        SUPABASE_URL: env.SUPABASE_URL,
        SUPABASE_JWKS_URL: env.SUPABASE_JWKS_URL
      },
      null,
      2
    )
  );
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
