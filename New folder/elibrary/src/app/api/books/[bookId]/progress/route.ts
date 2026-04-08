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
  const body = (await request.json()) as {
    scrollTop?: number;
    scrollProgress?: number;
    currentPage?: number;
    readingTimeSecondsDelta?: number;
    isCompleted?: boolean;
  };

  const supabase = await createClient();
  const { data: existing, error: existingError } = await supabase
    .from("reading_progress")
    .select("*")
    .eq("user_id", currentUser.profile.id)
    .eq("book_id", bookId)
    .maybeSingle();

  if (existingError) {
    return NextResponse.json({ error: existingError.message }, { status: 400 });
  }

  const payload = {
    user_id: currentUser.profile.id,
    book_id: bookId,
    scroll_top: Math.max(0, Math.round(body.scrollTop ?? existing?.scroll_top ?? 0)),
    scroll_progress: Math.max(
      0,
      Math.min(100, Number(body.scrollProgress ?? existing?.scroll_progress ?? 0)),
    ),
    current_page: Math.max(1, Math.round(body.currentPage ?? existing?.current_page ?? 1)),
    reading_time_seconds:
      Math.max(0, existing?.reading_time_seconds ?? 0) +
      Math.max(0, Math.round(body.readingTimeSecondsDelta ?? 0)),
    is_completed: body.isCompleted ?? existing?.is_completed ?? false,
  };

  const { error } = await supabase
    .from("reading_progress")
    .upsert(payload, { onConflict: "user_id,book_id" });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}
