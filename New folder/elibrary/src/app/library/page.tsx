import { AppShell } from "@/components/app-shell";
import { LibraryHome } from "@/components/library/library-home";
import { requireAuthenticatedUser } from "@/lib/auth";
import { getAllBooks } from "@/lib/books";

export default async function LibraryPage() {
  const { profile } = await requireAuthenticatedUser();
  const books = await getAllBooks();

  return (
    <AppShell
      profile={profile}
      eyebrow="Reader Dashboard"
      title="Your personal eLibrary"
      description="Browse the catalog, pick up right where you left off, save precise bookmarks, and use AI to summarize or question any uploaded book."
    >
      <LibraryHome books={books} profile={profile} />
    </AppShell>
  );
}
