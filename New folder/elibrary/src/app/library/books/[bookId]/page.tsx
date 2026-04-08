import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { ReaderClient } from "@/components/reader/reader-client";
import { requireAuthenticatedUser } from "@/lib/auth";
import { getBookById } from "@/lib/books";

export default async function ReaderPage({
  params,
}: {
  params: Promise<{ bookId: string }>;
}) {
  const { profile } = await requireAuthenticatedUser();
  const { bookId } = await params;
  const book = await getBookById(bookId);

  if (!book) {
    notFound();
  }

  return (
    <AppShell
      profile={profile}
      eyebrow="Book Reader"
      title={book.title}
      description="Your reading position is preserved automatically. Add bookmarks for key sections and use AI to summarize or answer questions from the uploaded content."
    >
      <ReaderClient
        bookId={book.id}
        title={book.title}
        author={book.author}
        category={book.category}
        description={book.description}
        signedPdfUrl={book.signed_pdf_url}
        initialSummary={book.ai_summary}
        initialFavorite={book.isFavorite}
        initialProgress={
          book.readingProgress
            ? {
                scrollTop: book.readingProgress.scroll_top,
                scrollProgress: book.readingProgress.scroll_progress,
                currentPage: book.readingProgress.current_page,
              }
            : null
        }
        initialBookmarks={book.bookmarks}
        pageCount={book.page_count}
      />
    </AppShell>
  );
}
