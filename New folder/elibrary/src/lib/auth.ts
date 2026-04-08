import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { type Profile, type UserRole } from "@/lib/types";

export async function getCurrentProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle<Profile>();

  return {
    user,
    profile:
      profile ??
      ({
        id: user.id,
        email: user.email ?? "",
        username: (user.user_metadata.username as string | undefined) ?? null,
        role: (user.user_metadata.role as UserRole | undefined) ?? "user",
        avatar_url: (user.user_metadata.avatar_url as string | undefined) ?? null,
        total_reading_time_minutes: 0,
        books_read_count: 0,
      } satisfies Profile),
  };
}

export async function requireAuthenticatedUser() {
  const currentUser = await getCurrentProfile();

  if (!currentUser) {
    redirect("/?auth=required");
  }

  return currentUser;
}

export async function requireRole(role: UserRole) {
  const currentUser = await requireAuthenticatedUser();

  if (currentUser.profile.role !== role) {
    redirect(currentUser.profile.role === "admin" ? "/admin" : "/library");
  }

  return currentUser;
}
