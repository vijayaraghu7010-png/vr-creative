import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { createOpenAIClient } from "@/lib/openai";
import { createClient } from "@/lib/supabase/server";
import { type Book } from "@/lib/types";

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const currentUser = await getCurrentProfile();

  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { question } = (await request.json()) as { question?: string };

  if (!question?.trim()) {
    return NextResponse.json({ error: "Question is required." }, { status: 400 });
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
      { error: "This PDF has no extracted text yet. Re-upload the file to enable Q&A." },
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
              text: "Answer only from the provided book text. If the answer is unclear, say so.",
            },
          ],
        },
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: `Book: ${book.title} by ${book.author}\n\nQuestion: ${question}\n\nBook text excerpt:\n${book.content_text.slice(0, 45000)}`,
            },
          ],
        },
      ],
    });

    const answer = response.output_text?.trim();

    if (!answer) {
      return NextResponse.json({ error: "No answer was generated." }, { status: 500 });
    }

    return NextResponse.json({ success: true, answer });
  } catch (routeError) {
    return NextResponse.json(
      {
        error:
          routeError instanceof Error ? routeError.message : "Unable to answer question.",
      },
      { status: 500 },
    );
  }
}
