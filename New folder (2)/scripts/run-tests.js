const assert = require("node:assert/strict");
const request = require("supertest");

const { createApp } = require("../src/create-app");

function createAdminClientStub(profile = { id: "user-1", email: "reader@example.com", role: "user", created_at: "2026-01-01T00:00:00.000Z" }) {
  return {
    from(table) {
      if (table === "users") {
        return {
          select() {
            return {
              eq() {
                return {
                  single: async () => ({ data: profile, error: null })
                };
              }
            };
          }
        };
      }

      throw new Error(`Unexpected table access in test stub: ${table}`);
    }
  };
}

function createTestApp(overrides = {}) {
  return createApp({
    env: {
      APP_URL: "http://localhost:3000",
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_ANON_KEY: "anon-key",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
      SUPABASE_JWKS_URL: "https://example.supabase.co/auth/v1/.well-known/jwks.json",
      ...overrides.env
    },
    adminClient: overrides.adminClient || createAdminClientStub(),
    createAnonClient: overrides.createAnonClient || (() => ({ auth: {} })),
    verifyAccessToken: overrides.verifyAccessToken || (async () => ({ sub: "user-1" }))
  });
}

async function run(name, fn) {
  try {
    await fn();
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    console.error(error);
    process.exitCode = 1;
  }
}

(async () => {
  await run("health endpoint", async () => {
    const app = createTestApp();
    const response = await request(app).get("/api/health");
    assert.equal(response.status, 200);
    assert.equal(response.body.status, "ok");
  });

  await run("config endpoint", async () => {
    const app = createTestApp();
    const response = await request(app).get("/api/config");
    assert.equal(response.status, 200);
    assert.equal(response.body.supabaseUrl, "https://example.supabase.co");
    assert.equal(response.body.supabaseAnonKey, "anon-key");
  });

  await run("auth protection", async () => {
    const app = createTestApp();
    const response = await request(app).get("/api/auth/me");
    assert.equal(response.status, 401);
    assert.equal(response.body.error.code, "UNAUTHORIZED");
  });

  await run("authenticated profile", async () => {
    const app = createTestApp({
      adminClient: createAdminClientStub({
        id: "admin-1",
        email: "admin@example.com",
        role: "admin",
        created_at: "2026-01-01T00:00:00.000Z"
      })
    });
    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer fake-token");
    assert.equal(response.status, 200);
    assert.equal(response.body.user.role, "admin");
  });

  if (process.exitCode) {
    process.exit(process.exitCode);
  }
})();
