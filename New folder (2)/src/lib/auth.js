const { createRemoteJWKSet, jwtVerify } = require("jose");

const jwksCache = new Map();

function getRemoteJwks(env) {
  const cacheKey = env.SUPABASE_JWKS_URL;
  if (!jwksCache.has(cacheKey)) {
    jwksCache.set(cacheKey, createRemoteJWKSet(new URL(cacheKey)));
  }
  return jwksCache.get(cacheKey);
}

async function verifySupabaseAccessToken(token, env) {
  const { payload } = await jwtVerify(token, getRemoteJwks(env), {
    issuer: env.SUPABASE_ISSUER,
    audience: "authenticated"
  });

  return payload;
}

module.exports = {
  verifySupabaseAccessToken
};
