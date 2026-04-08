# eLibrary Architecture

## Core Stack

- Next.js 16 App Router with React 19 and TypeScript
- Supabase for authentication, PostgreSQL, storage, and row level security
- Tailwind CSS v4 for styling
- Framer Motion for premium UI motion

## Delivery Plan

1. Authentication and access control
2. Book catalog CRUD and storage uploads
3. Reader, bookmarks, and resume state
4. Favorites, profile analytics, and reading metrics
5. OpenAI summaries and Q&A

## Auth Model

- Supabase Auth handles email/password plus Google and Apple OAuth
- `profiles` stores app-specific identity and role metadata
- Roles: `user`, `admin`
- Requested admin credentials are provisioned by a bootstrap script that creates:
  - auth user using `ADMIN_EMAIL` and `ADMIN_PASSWORD`
  - matching profile row with username `ADMIN_USERNAME`
  - role `admin`
- Login accepts email for normal users and the configured username alias for the admin account

## Route Strategy

- `/` marketing + auth experience
- `/auth/callback` OAuth exchange endpoint
- `/library` authenticated user area
- `/admin` admin dashboard shell
- middleware refreshes Supabase cookies for SSR
- server-side guards enforce role checks on protected pages

## Data Model (initial auth slice)

- `profiles`
  - `id uuid` references `auth.users`
  - `email text`
  - `username text`
  - `role user_role`
  - `avatar_url text`
  - `total_reading_time_minutes int`
  - `books_read_count int`
  - timestamps

## Next Feature Slices

- `books`, `book_favorites`, and `reading_progress` tables
- Supabase storage buckets for covers and PDFs
- PDF reader with exact-position resume
- OpenAI-powered summaries and retrieval-style Q&A
