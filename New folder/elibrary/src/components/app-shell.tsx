import Link from "next/link";
import { LogOut, Shield, UserRound } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { type Profile } from "@/lib/types";

type AppShellProps = {
  profile: Profile;
  title: string;
  eyebrow: string;
  description: string;
  children: React.ReactNode;
};

export function AppShell({
  profile,
  title,
  eyebrow,
  description,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(245,158,11,0.12),_transparent_18%),linear-gradient(180deg,_rgba(248,250,252,1),_rgba(240,249,255,1))] text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,_rgba(245,158,11,0.12),_transparent_20%),linear-gradient(180deg,_rgba(2,6,23,1),_rgba(15,23,42,1))] dark:text-white">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-6 py-8 sm:px-8 lg:px-10">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-4">
            <div>
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-amber-600 dark:text-amber-300">
              {eyebrow}
            </p>
            <h1 className="mt-2 font-display text-3xl">{title}</h1>
            <p className="mt-3 max-w-2xl text-slate-600 dark:text-slate-300">{description}</p>
            </div>

            <nav className="flex flex-wrap gap-3 text-sm font-medium">
              <Link
                href="/library"
                className="rounded-full border border-slate-200/80 bg-white/70 px-4 py-2 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/8"
              >
                Library
              </Link>
              <Link
                href="/profile"
                className="rounded-full border border-slate-200/80 bg-white/70 px-4 py-2 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/8"
              >
                Profile
              </Link>
              {profile.role === "admin" ? (
                <Link
                  href="/admin"
                  className="rounded-full border border-slate-200/80 bg-white/70 px-4 py-2 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/8"
                >
                  Admin
                </Link>
              ) : null}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-full border border-slate-200/80 bg-white/70 px-4 py-2 text-sm shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/8">
              <span className="inline-flex items-center gap-2">
                {profile.role === "admin" ? (
                  <Shield className="h-4 w-4 text-amber-500" />
                ) : (
                  <UserRound className="h-4 w-4 text-teal-500" />
                )}
                {profile.username ?? profile.email}
              </span>
            </div>
            <ThemeToggle />
            <form action={signOut}>
              <button className="inline-flex h-11 items-center gap-2 rounded-full border border-slate-200/80 bg-white/70 px-4 text-sm font-medium shadow-sm backdrop-blur transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-white/8">
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </form>
          </div>
        </header>

        <div className="mt-10 flex-1">{children}</div>
      </div>
    </div>
  );
}
