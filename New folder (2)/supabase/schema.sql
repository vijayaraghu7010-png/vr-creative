begin;

create extension if not exists "pgcrypto";

create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique not null,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text not null,
  description text not null,
  cover_url text,
  file_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.book_categories (
  book_id uuid not null references public.books (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (book_id, category_id)
);

create table if not exists public.reading_progress (
  user_id uuid not null references public.users (id) on delete cascade,
  book_id uuid not null references public.books (id) on delete cascade,
  progress numeric(5, 2) not null default 0 check (progress >= 0 and progress <= 100),
  updated_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

create table if not exists public.book_content_blocks (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books (id) on delete cascade,
  block_type text not null check (block_type in ('text', 'image', 'heading')),
  content text,
  asset_url text,
  sort_order integer not null default 0,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, role)
  values (new.id, new.email, 'user')
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists touch_books_updated_at on public.books;
create trigger touch_books_updated_at
before update on public.books
for each row execute procedure public.touch_updated_at();

drop trigger if exists touch_book_content_blocks_updated_at on public.book_content_blocks;
create trigger touch_book_content_blocks_updated_at
before update on public.book_content_blocks
for each row execute procedure public.touch_updated_at();

alter table public.users enable row level security;
alter table public.books enable row level security;
alter table public.categories enable row level security;
alter table public.book_categories enable row level security;
alter table public.reading_progress enable row level security;
alter table public.book_content_blocks enable row level security;

drop policy if exists "users can view own profile" on public.users;
create policy "users can view own profile"
on public.users
for select
to authenticated
using (auth.uid() = id);

drop policy if exists "books are readable by authenticated users" on public.books;
create policy "books are readable by authenticated users"
on public.books
for select
to authenticated
using (true);

drop policy if exists "categories are readable by authenticated users" on public.categories;
create policy "categories are readable by authenticated users"
on public.categories
for select
to authenticated
using (true);

drop policy if exists "book categories are readable by authenticated users" on public.book_categories;
create policy "book categories are readable by authenticated users"
on public.book_categories
for select
to authenticated
using (true);

drop policy if exists "content blocks are readable by authenticated users" on public.book_content_blocks;
create policy "content blocks are readable by authenticated users"
on public.book_content_blocks
for select
to authenticated
using (true);

drop policy if exists "users can view own reading progress" on public.reading_progress;
create policy "users can view own reading progress"
on public.reading_progress
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "users can upsert own reading progress" on public.reading_progress;
create policy "users can upsert own reading progress"
on public.reading_progress
for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

commit;
