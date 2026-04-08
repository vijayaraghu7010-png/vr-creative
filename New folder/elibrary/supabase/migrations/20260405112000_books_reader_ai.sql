create extension if not exists pgcrypto;

create or replace function public.is_admin(check_user_id uuid default auth.uid())
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = check_user_id
      and role = 'admin'
  );
$$;

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text not null,
  category text not null,
  description text not null,
  cover_path text,
  pdf_path text not null,
  content_text text,
  ai_summary text,
  page_count integer,
  is_published boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.book_favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  book_id uuid not null references public.books (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, book_id)
);

create table if not exists public.reading_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  book_id uuid not null references public.books (id) on delete cascade,
  scroll_top integer not null default 0,
  scroll_progress numeric(6, 3) not null default 0,
  current_page integer not null default 1,
  reading_time_seconds integer not null default 0,
  is_completed boolean not null default false,
  completed_at timestamptz,
  last_read_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, book_id)
);

create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  book_id uuid not null references public.books (id) on delete cascade,
  label text not null,
  scroll_top integer not null default 0,
  scroll_progress numeric(6, 3) not null default 0,
  current_page integer not null default 1,
  created_at timestamptz not null default timezone('utc', now())
);

create or replace function public.set_books_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists set_books_updated_at on public.books;
create trigger set_books_updated_at
  before update on public.books
  for each row execute procedure public.set_books_updated_at();

create or replace function public.touch_reading_progress()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  new.last_read_at = timezone('utc', now());

  if new.is_completed and new.completed_at is null then
    new.completed_at = timezone('utc', now());
  end if;

  if not new.is_completed then
    new.completed_at = null;
  end if;

  return new;
end;
$$;

drop trigger if exists touch_reading_progress on public.reading_progress;
create trigger touch_reading_progress
  before update on public.reading_progress
  for each row execute procedure public.touch_reading_progress();

create or replace function public.sync_profile_metrics()
returns trigger
language plpgsql
as $$
declare
  target_user uuid;
begin
  target_user = coalesce(new.user_id, old.user_id);

  update public.profiles
  set
    total_reading_time_minutes = coalesce((
      select ceil(sum(reading_time_seconds) / 60.0)::integer
      from public.reading_progress
      where user_id = target_user
    ), 0),
    books_read_count = coalesce((
      select count(*)
      from public.reading_progress
      where user_id = target_user
        and is_completed = true
    ), 0),
    updated_at = timezone('utc', now())
  where id = target_user;

  return coalesce(new, old);
end;
$$;

drop trigger if exists sync_profile_metrics on public.reading_progress;
create trigger sync_profile_metrics
  after insert or update or delete on public.reading_progress
  for each row execute procedure public.sync_profile_metrics();

alter table public.books enable row level security;
alter table public.book_favorites enable row level security;
alter table public.reading_progress enable row level security;
alter table public.bookmarks enable row level security;

create policy "Authenticated users can read published books"
  on public.books
  for select
  to authenticated
  using (is_published = true or public.is_admin());

create policy "Admins can insert books"
  on public.books
  for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update books"
  on public.books
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete books"
  on public.books
  for delete
  to authenticated
  using (public.is_admin());

create policy "Users manage their favorites"
  on public.book_favorites
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage their progress"
  on public.reading_progress
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Admins can read all progress"
  on public.reading_progress
  for select
  to authenticated
  using (public.is_admin());

create policy "Users manage their bookmarks"
  on public.bookmarks
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Admins can read all bookmarks"
  on public.bookmarks
  for select
  to authenticated
  using (public.is_admin());

insert into storage.buckets (id, name, public)
values ('book-covers', 'book-covers', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('book-pdfs', 'book-pdfs', false)
on conflict (id) do nothing;

create policy "Book covers are publicly readable"
  on storage.objects
  for select
  to public
  using (bucket_id = 'book-covers');

create policy "Admins can manage book covers"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'book-covers' and public.is_admin())
  with check (bucket_id = 'book-covers' and public.is_admin());

create policy "Admins can manage book pdfs"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'book-pdfs' and public.is_admin())
  with check (bucket_id = 'book-pdfs' and public.is_admin());
