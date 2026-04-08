"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { type AuthActionState } from "@/lib/types";

const signInSchema = z.object({
  identifier: z.string().min(1, "Email or username is required."),
  password: z.string().min(1, "Password is required."),
});

const signUpSchema = z.object({
  email: z.email("Please enter a valid email address."),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters.")
    .max(24, "Username must be 24 characters or fewer."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters for reader accounts."),
});

async function resolvePostLoginRedirect() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return "/library";
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle<{ role: "user" | "admin" }>();

  return profile?.role === "admin" ? "/admin" : "/library";
}

export async function signInWithPassword(
  _: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signInSchema.safeParse({
    identifier: formData.get("identifier"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message };
  }

  const supabase = await createClient();
  const identifier = parsed.data.identifier.trim();
  const email =
    identifier.toLowerCase() === env.adminUsername.toLowerCase()
      ? env.adminEmail
      : identifier;

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: parsed.data.password,
  });

  if (error) {
    return { error: error.message };
  }

  redirect(await resolvePostLoginRedirect());
}

export async function signUpWithPassword(
  _: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signUpSchema.safeParse({
    email: formData.get("email"),
    username: formData.get("username"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${env.siteUrl}/auth/callback`,
      data: {
        username: parsed.data.username,
        role: "user",
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  return {
    success:
      "Account created. Check your email if confirmation is enabled, then sign in.",
  };
}

async function signInWithOAuthProvider(provider: "google" | "apple") {
  const supabase = await createClient();
  const requestHeaders = await headers();
  const forwardedHost = requestHeaders.get("x-forwarded-host");
  const origin =
    requestHeaders.get("origin") ??
    (forwardedHost ? `https://${forwardedHost}` : env.siteUrl);

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    redirect(`/?error=${encodeURIComponent(error.message)}`);
  }

  if (!data.url) {
    redirect("/?error=Unable%20to%20start%20OAuth%20flow.");
  }

  redirect(data.url);
}

export async function signInWithGoogle() {
  await signInWithOAuthProvider("google");
}

export async function signInWithApple() {
  await signInWithOAuthProvider("apple");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
