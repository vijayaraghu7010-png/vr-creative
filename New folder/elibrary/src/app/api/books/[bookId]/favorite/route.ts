import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const currentUser = await getCurrentProfile();

  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { bookId } = await context.params;
  const supabase = await createClient();
  const { isFavorite } = await request.json();

  const query = supabase.from("book_favorites");
  const result = isFavorite
    ? await query.insert({
        user_id: currentUser.profile.id,
        book_id: bookId,
      })
    : await query
        .delete()
        .eq("user_id", currentUser.profile.id)
        .eq("book_id", bookId);

  if (result.error) {
    return NextResponse.json({ error: result.error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true, isFavorite });
}
