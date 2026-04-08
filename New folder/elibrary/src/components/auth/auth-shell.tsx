import { BookOpenText, ShieldCheck, Sparkles } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { AuthTabs } from "@/components/auth/auth-tabs";
import { type AuthActionState, type Profile } from "@/lib/types";

type AuthShellProps = {
  initialState?: AuthActionState;
  profile?: Profile | null;
};

const highlights = [
  {
    title: "Reader memory",
    description: "Resume from your exact last scroll position, automatically.",
    icon: BookOpenText,
  },
  {
    title: "Admin control",
    description: "Manage covers, PDFs, metadata, and publishing from one place.",
    icon: ShieldCheck,
  },
  {
    title: "AI assistance",
    description: "Deliver instant summaries and in-book Q&A with OpenAI.",
    icon: Sparkles,
  },
];

const isDevelopment = process.env.NODE_ENV === "development";

export function AuthShell({ initialState, profile }: AuthShellProps) {
  return (
    <div className="relative isolate overflow-hidden">
      <div className="absolute inset-0 -z-20 bg-[radial-gradient(circle_at_top_left,_rgba(245,158,11,0.28),_transparent_28%),radial-gradient(circle_at_bottom_right,_rgba(20,184,166,0.22),_transparent_30%),linear-gradient(135deg,_#fffdf8,_#ecfeff_52%,_#f8fafc)] dark:bg-[radial-gradient(circle_at_top_left,_rgba(245,158,11,0.16),_transparent_25%),radial-gradient(circle_at_bottom_right,_rgba(20,184,166,0.18),_transparent_28%),linear-gradient(135deg,_#020617,_#0f172a_45%,_#111827)]" />
      <div className="absolute inset-x-0 top-0 -z-10 h-72 bg-[linear-gradient(180deg,rgba(255,255,255,0.8),transparent)] dark:bg-[linear-gradient(180deg,rgba(15,23,42,0.85),transparent)]" />

      <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8 sm:px-8 lg:px-10">
        <header className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-amber-600 dark:text-amber-300">
              Velora eLibrary
            </p>
            <h1 className="mt-2 font-display text-3xl text-slate-950 dark:text-white sm:text-4xl">
              A premium reading workspace for modern digital collections.
            </h1>
          </div>
          <ThemeToggle />
        </header>

        <section className="grid flex-1 gap-10 py-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="space-y-8">
            <div className="max-w-2xl space-y-5">
              <p className="inline-flex items-center rounded-full border border-amber-500/30 bg-white/70 px-4 py-2 text-sm text-slate-700 shadow-sm backdrop-blur dark:border-white/15 dark:bg-white/10 dark:text-slate-200">
                Built for curated learning libraries, premium reading, and content teams.
              </p>
              <p className="max-w-xl text-lg leading-8 text-slate-600 dark:text-slate-300">
                Authentication is live first so we can safely layer catalog CRUD, reader state,
                favorites, and AI features on top of a solid foundation.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {highlights.map(({ title, description, icon: Icon }) => (
                <div
                  key={title}
                  className="rounded-3xl border border-slate-200/80 bg-white/70 p-5 shadow-[0_20px_60px_-32px_rgba(15,23,42,0.5)] backdrop-blur dark:border-white/10 dark:bg-white/6"
                >
                  <Icon className="h-6 w-6 text-teal-600 dark:text-teal-300" />
                  <h2 className="mt-4 font-semibold text-slate-950 dark:text-white">{title}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                    {description}
                  </p>
                </div>
              ))}
            </div>

            {isDevelopment ? (
              <div className="rounded-3xl border border-slate-200/80 bg-slate-950 px-6 py-5 text-white shadow-2xl dark:border-white/10">
                <p className="text-sm uppercase tracking-[0.24em] text-amber-300">
                  Local starter admin access
                </p>
                <div className="mt-3 flex flex-wrap gap-6 text-sm text-slate-200">
                  <p>
                    Username: <span className="font-semibold text-white">VR</span>
                  </p>
                  <p>
                    Password: <span className="font-semibold text-white">7</span>
                  </p>
                </div>
                <p className="mt-3 text-sm text-slate-300">
                  Provision the account after Supabase env vars are configured with
                  `npm run bootstrap:admin`.
                </p>
              </div>
            ) : null}

            {profile ? (
              <div className="rounded-3xl border border-emerald-500/30 bg-emerald-500/10 px-6 py-5 text-sm text-emerald-950 dark:text-emerald-100">
                Signed in as {profile.username ?? profile.email}. Continue to your{" "}
                <a
                  href={profile.role === "admin" ? "/admin" : "/library"}
                  className="font-semibold underline decoration-emerald-500/50 underline-offset-4"
                >
                  {profile.role === "admin" ? "admin workspace" : "library dashboard"}
                </a>
                .
              </div>
            ) : null}
          </div>

          <AuthTabs initialState={initialState} />
        </section>
      </main>
    </div>
  );
}
