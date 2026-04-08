import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getPublicCoverUrl, getSignedPdfUrl } from "@/lib/storage";
import {
  type Book,
  type BookListItem,
  type Bookmark,
  type Favorite,
  type ReadingProgress,
} from "@/lib/types";

export async function getAllBooks() {
  const supabase = await createClient();
  const currentUser = await getCurrentProfile();

  const { data: books, error } = await supabase
    .from("books")
    .select("*")
    .order("created_at", { ascending: false })
    .returns<Book[]>();

  if (error) {
    throw new Error(error.message);
  }

  if (!currentUser) {
    return books.map((book) => ({
      ...book,
      cover_url: getPublicCoverUrl(book.cover_path),
      is_favorite: false,
      reading_progress: null,
    }));
  }

  const [{ data: favorites }, { data: progress }] = await Promise.all([
    supabase
      .from("book_favorites")
      .select("*")
      .eq("user_id", currentUser.profile.id)
      .returns<Favorite[]>(),
    supabase
      .from("reading_progress")
      .select("*")
      .eq("user_id", currentUser.profile.id)
      .returns<ReadingProgress[]>(),
  ]);

  const favoriteIds = new Set((favorites ?? []).map((favorite) => favorite.book_id));
  const progressMap = new Map((progress ?? []).map((item) => [item.book_id, item]));

  return books.map((book) => ({
    ...book,
    cover_url: getPublicCoverUrl(book.cover_path),
    is_favorite: favoriteIds.has(book.id),
    reading_progress: progressMap.get(book.id) ?? null,
  }));
}

export async function getBookById(bookId: string) {
  const supabase = await createClient();
  const currentUser = await getCurrentProfile();

  const { data: book, error } = await supabase
    .from("books")
    .select("*")
    .eq("id", bookId)
    .maybeSingle<Book>();

  if (error) {
    throw new Error(error.message);
  }

  if (!book) {
    return null;
  }

  let readingProgress: ReadingProgress | null = null;
  let bookmarks: Bookmark[] = [];
  let isFavorite = false;

  if (currentUser) {
    const [{ data: progress }, { data: bookmarkRows }, { data: favorite }] =
      await Promise.all([
        supabase
          .from("reading_progress")
          .select("*")
          .eq("user_id", currentUser.profile.id)
          .eq("book_id", bookId)
          .maybeSingle<ReadingProgress>(),
        supabase
          .from("bookmarks")
          .select("*")
          .eq("user_id", currentUser.profile.id)
          .eq("book_id", bookId)
          .order("created_at", { ascending: false })
          .returns<Bookmark[]>(),
        supabase
          .from("book_favorites")
          .select("*")
          .eq("user_id", currentUser.profile.id)
          .eq("book_id", bookId)
          .maybeSingle<Favorite>(),
      ]);

    readingProgress = progress ?? null;
    bookmarks = bookmarkRows ?? [];
    isFavorite = Boolean(favorite);
  }

  return {
    ...book,
    cover_url: getPublicCoverUrl(book.cover_path),
    signed_pdf_url: await getSignedPdfUrl(book.pdf_path),
    readingProgress,
    bookmarks,
    isFavorite,
  };
}

export async function getAdminBooks() {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("books")
    .select("*")
    .order("created_at", { ascending: false })
    .returns<Book[]>();

  if (error) {
    throw new Error(error.message);
  }

  return data.map((book) => ({
    ...book,
    cover_url: getPublicCoverUrl(book.cover_path),
  }));
}

export type ReaderBookData = NonNullable<Awaited<ReturnType<typeof getBookById>>>;
export type LibraryBookData = (BookListItem & { cover_url: string | null })[];
