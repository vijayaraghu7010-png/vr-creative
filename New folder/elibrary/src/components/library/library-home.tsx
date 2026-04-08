import Image from "next/image";
import Link from "next/link";
import { BookOpenText, Clock3, Heart, LibraryBig } from "lucide-react";
import { FavoriteButton } from "@/components/library/favorite-button";
import { type LibraryBookData } from "@/lib/books";
import { type Profile } from "@/lib/types";
import { formatReadingTime } from "@/lib/utils";

type LibraryHomeProps = {
  books: LibraryBookData;
  profile: Profile;
};

export function LibraryHome({ books, profile }: LibraryHomeProps) {
  const continueReading = books.find((book) => book.reading_progress);
  const favoriteBooks = books.filter((book) => book.is_favorite);

  return (
    <div className="space-y-10">
      <section className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <article className="overflow-hidden rounded-[2rem] border border-slate-200/80 bg-slate-950 p-8 text-white shadow-2xl dark:border-white/10">
          <p className="text-sm uppercase tracking-[0.28em] text-amber-300">
            Reader cockpit
          </p>
          <h2 className="mt-4 max-w-2xl font-display text-4xl">
            Browse your shelf, jump back into a PDF, and let AI unpack the hard parts.
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <MetricCard
              icon={Clock3}
              label="Reading time"
              value={formatReadingTime(profile.total_reading_time_minutes)}
            />
            <MetricCard
              icon={BookOpenText}
              label="Books read"
              value={`${profile.books_read_count}`}
            />
            <MetricCard
              icon={Heart}
              label="Favorites"
              value={`${favoriteBooks.length}`}
            />
          </div>
        </article>

        <article className="rounded-[2rem] border border-slate-200/80 bg-white/75 p-6 shadow-[0_18px_60px_-35px_rgba(15,23,42,0.55)] backdrop-blur dark:border-white/10 dark:bg-white/8">
          <p className="text-sm uppercase tracking-[0.28em] text-teal-600 dark:text-teal-300">
            Continue reading
          </p>
          {continueReading ? (
            <>
              <h3 className="mt-4 text-2xl font-semibold">{continueReading.title}</h3>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-300">
                Page {continueReading.reading_progress?.current_page ?? 1} •{" "}
                {Math.round(continueReading.reading_progress?.scroll_progress ?? 0)}%
              </p>
              <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
                {continueReading.description}
              </p>
              <Link
                href={`/library/books/${continueReading.id}`}
                className="mt-6 inline-flex rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 dark:bg-white dark:text-slate-950"
              >
                Resume reader
              </Link>
            </>
          ) : (
            <div className="mt-6 rounded-3xl border border-dashed border-slate-300/70 px-5 py-8 text-sm text-slate-500 dark:border-white/15 dark:text-slate-300">
              Your reading timeline will appear here once you open a book.
            </div>
          )}
        </article>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-amber-600 dark:text-amber-300">
              Catalog
            </p>
            <h2 className="mt-2 text-3xl font-semibold">Available books</h2>
          </div>
          <div className="rounded-full border border-slate-200/80 bg-white/70 px-4 py-2 text-sm text-slate-600 shadow-sm dark:border-white/10 dark:bg-white/8 dark:text-slate-300">
            {books.length} book{books.length === 1 ? "" : "s"}
          </div>
        </div>

        {books.length === 0 ? (
          <div className="rounded-[2rem] border border-dashed border-slate-300/70 px-6 py-10 text-center text-slate-500 dark:border-white/15 dark:text-slate-300">
            No books have been published yet. Admin uploads will appear here.
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {books.map((book) => (
              <article
                key={book.id}
                className="group overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white/80 shadow-[0_18px_60px_-35px_rgba(15,23,42,0.55)] backdrop-blur dark:border-white/10 dark:bg-white/8"
              >
                <div className="relative h-64 overflow-hidden bg-slate-200 dark:bg-slate-900">
                  {book.cover_url ? (
                    <Image
                      src={book.cover_url}
                      alt={book.title}
                      fill
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-500 dark:text-slate-300">
                      <LibraryBig className="h-12 w-12" />
                    </div>
                  )}
                </div>

                <div className="space-y-4 p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm uppercase tracking-[0.18em] text-teal-600 dark:text-teal-300">
                        {book.category}
                      </p>
                      <h3 className="mt-2 text-2xl font-semibold">{book.title}</h3>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">
                        {book.author}
                      </p>
                    </div>
                    <FavoriteButton
                      bookId={book.id}
                      initialFavorite={Boolean(book.is_favorite)}
                    />
                  </div>

                  <p className="line-clamp-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
                    {book.description}
                  </p>

                  <div className="flex items-center justify-between">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-400">
                      {book.reading_progress
                        ? `Resume on page ${book.reading_progress.current_page}`
                        : "New in your shelf"}
                    </p>
                    <Link
                      href={`/library/books/${book.id}`}
                      className="inline-flex rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:-translate-y-0.5 dark:bg-white dark:text-slate-950"
                    >
                      {book.reading_progress ? "Continue" : "Open reader"}
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

type MetricCardProps = {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
};

function MetricCard({ icon: Icon, label, value }: MetricCardProps) {
  return (
    <div className="rounded-[1.5rem] border border-white/10 bg-white/10 p-4 backdrop-blur">
      <Icon className="h-5 w-5 text-amber-300" />
      <p className="mt-4 text-sm text-slate-200">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
    </div>
  );
}
