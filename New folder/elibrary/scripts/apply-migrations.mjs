import { readFile } from "node:fs/promises";
import { Client } from "pg";

const connectionString = process.argv[2];

if (!connectionString) {
  console.error("Usage: node scripts/apply-migrations.mjs <postgres-connection-string>");
  process.exit(1);
}

const files = [
  "supabase/migrations/20260405103000_auth_profiles.sql",
  "supabase/migrations/20260405112000_books_reader_ai.sql",
];

const client = new Client({
  connectionString,
  ssl: {
    rejectUnauthorized: false,
  },
});

try {
  await client.connect();
  console.log("Connected to database.");

  for (const file of files) {
    const sql = await readFile(file, "utf8");
    console.log(`Applying ${file}...`);
    await client.query(sql);
    console.log(`Applied ${file}`);
  }

  console.log("All migrations applied successfully.");
} catch (error) {
  console.error(
    `Migration failed: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
