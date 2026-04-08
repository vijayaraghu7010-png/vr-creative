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
    label?: string;
    scrollTop?: number;
    scrollProgress?: number;
    currentPage?: number;
  };

  const label = body.label?.trim();

  if (!label) {
    return NextResponse.json({ error: "Bookmark label is required." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookmarks")
    .insert({
      user_id: currentUser.profile.id,
      book_id: bookId,
      label,
      scroll_top: Math.max(0, Math.round(body.scrollTop ?? 0)),
      scroll_progress: Math.max(
        0,
        Math.min(100, Number(body.scrollProgress ?? 0)),
      ),
      current_page: Math.max(1, Math.round(body.currentPage ?? 1)),
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true, bookmark: data });
}

export async function DELETE(request: Request) {
  const currentUser = await getCurrentProfile();

  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const bookmarkId = searchParams.get("bookmarkId");

  if (!bookmarkId) {
    return NextResponse.json({ error: "Bookmark id is required." }, { status: 400 });
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("bookmarks")
    .delete()
    .eq("id", bookmarkId)
    .eq("user_id", currentUser.profile.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true, bookmarkId });
}
