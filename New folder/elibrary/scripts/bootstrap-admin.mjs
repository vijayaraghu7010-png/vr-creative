import { createClient } from "@supabase/supabase-js";

const required = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "ADMIN_EMAIL",
  "ADMIN_USERNAME",
  "ADMIN_PASSWORD",
];

const missing = required.filter((key) => !process.env[key]);

if (missing.length > 0) {
  console.error(`Missing environment variables: ${missing.join(", ")}`);
  process.exit(1);
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);

const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
const adminUsername = process.env.ADMIN_USERNAME;

const { data: existingUsers, error: listError } =
  await supabase.auth.admin.listUsers();

if (listError) {
  console.error("Failed to list Supabase users:", listError.message);
  process.exit(1);
}

const existingAdmin = existingUsers.users.find((user) => user.email === adminEmail);

let adminUserId = existingAdmin?.id;

if (!adminUserId) {
  const { data, error } = await supabase.auth.admin.createUser({
    email: adminEmail,
    password: adminPassword,
    email_confirm: true,
    user_metadata: {
      username: adminUsername,
      role: "admin",
    },
  });

  if (error || !data.user) {
    console.error("Failed to create admin user:", error?.message ?? "Unknown error");
    process.exit(1);
  }

  adminUserId = data.user.id;
  console.log(`Created admin auth user for ${adminEmail}`);
} else {
  const updatePayload = {
    user_metadata: {
      username: adminUsername,
      role: "admin",
    },
  };

  let { error } = await supabase.auth.admin.updateUserById(adminUserId, {
    ...updatePayload,
    password: adminPassword,
  });

  if (error && adminPassword.length < 6) {
    ({ error } = await supabase.auth.admin.updateUserById(adminUserId, updatePayload));
  }

  if (error) {
    console.error("Failed to update admin auth user:", error.message);
    process.exit(1);
  }

  console.log(`Updated existing admin auth user for ${adminEmail}`);
}

const { error: profileError } = await supabase.from("profiles").upsert(
  {
    id: adminUserId,
    email: adminEmail,
    username: adminUsername,
    role: "admin",
  },
  { onConflict: "id" },
);

if (profileError) {
  console.error("Failed to upsert admin profile:", profileError.message);
  process.exit(1);
}

console.log(`Admin account ready: username=${adminUsername}, email=${adminEmail}`);
