import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { createOpenAIClient } from "@/lib/openai";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { type Book } from "@/lib/types";

export async function POST(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const currentUser = await getCurrentProfile();

  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { bookId } = await context.params;
  const supabase = await createClient();
  const { data: book, error } = await supabase
    .from("books")
    .select("*")
    .eq("id", bookId)
    .maybeSingle<Book>();

  if (error || !book) {
    return NextResponse.json(
      { error: error?.message ?? "Book not found." },
      { status: 404 },
    );
  }

  if (!book.content_text) {
    return NextResponse.json(
      { error: "This PDF has no extracted text yet. Re-upload the file to generate AI output." },
      { status: 400 },
    );
  }

  try {
    const openai = createOpenAIClient();
    const response = await openai.responses.create({
      model: "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content: [
            {
              type: "input_text",
              text: "You summarize books for readers. Be accurate, concise, and do not invent facts.",
            },
          ],
        },
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: `Title: ${book.title}\nAuthor: ${book.author}\nCategory: ${book.category}\nDescription: ${book.description}\n\nBook text excerpt:\n${book.content_text.slice(0, 30000)}\n\nWrite a premium-reader summary in 5-7 sentences.`,
            },
          ],
        },
      ],
    });

    const summary = response.output_text?.trim();

    if (!summary) {
      return NextResponse.json({ error: "No summary was generated." }, { status: 500 });
    }

    const adminSupabase = createAdminClient();
    await adminSupabase.from("books").update({ ai_summary: summary }).eq("id", bookId);

    return NextResponse.json({ success: true, summary });
  } catch (routeError) {
    return NextResponse.json(
      {
        error:
          routeError instanceof Error
            ? routeError.message
            : "Unable to generate summary.",
      },
      { status: 500 },
    );
  }
}
