import { BarChart3, Clock3, LibraryBig } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { requireAuthenticatedUser } from "@/lib/auth";
import { getAllBooks } from "@/lib/books";
import { formatReadingTime } from "@/lib/utils";

export default async function ProfilePage() {
  const { profile } = await requireAuthenticatedUser();
  const books = await getAllBooks();
  const inProgress = books.filter((book) => book.reading_progress && !book.reading_progress.is_completed);
  const completed = books.filter((book) => book.reading_progress?.is_completed);

  return (
    <AppShell
      profile={profile}
      eyebrow="Profile"
      title="Reading analytics and habits"
      description="This profile is driven by your real reading progress events. As you read, bookmark, and complete books, these totals update automatically."
    >
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard icon={Clock3} label="Total reading time" value={formatReadingTime(profile.total_reading_time_minutes)} />
        <StatCard icon={LibraryBig} label="Books completed" value={`${profile.books_read_count}`} />
        <StatCard icon={BarChart3} label="Currently in progress" value={`${inProgress.length}`} />
      </div>

      <section className="mt-8 grid gap-4 lg:grid-cols-2">
        <Panel
          title="In progress"
          items={inProgress.map((book) => `${book.title} • page ${book.reading_progress?.current_page ?? 1}`)}
          empty="No active books right now."
        />
        <Panel
          title="Completed"
          items={completed.map((book) => book.title)}
          empty="You have not completed any books yet."
        />
      </section>
    </AppShell>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <article className="rounded-[1.75rem] border border-slate-200/80 bg-white/75 p-6 shadow-[0_18px_60px_-35px_rgba(15,23,42,0.55)] backdrop-blur dark:border-white/10 dark:bg-white/8">
      <Icon className="h-6 w-6 text-teal-600 dark:text-teal-300" />
      <p className="mt-5 text-sm text-slate-500 dark:text-slate-300">{label}</p>
      <p className="mt-2 text-3xl font-semibold">{value}</p>
    </article>
  );
}

function Panel({
  title,
  items,
  empty,
}: {
  title: string;
  items: string[];
  empty: string;
}) {
  return (
    <section className="rounded-[1.75rem] border border-slate-200/80 bg-white/75 p-6 shadow-[0_18px_60px_-35px_rgba(15,23,42,0.55)] backdrop-blur dark:border-white/10 dark:bg-white/8">
      <h2 className="text-2xl font-semibold">{title}</h2>
      <div className="mt-5 space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-300">{empty}</p>
        ) : (
          items.map((item) => (
            <div
              key={item}
              className="rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 text-sm dark:border-white/10 dark:bg-white/6"
            >
              {item}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
