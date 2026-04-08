create table if not exists public.books (
  id bigint generated always as identity primary key,
  title text not null,
  short_title text not null,
  author text not null,
  genre text not null,
  section text not null check (section in ('recommended', 'trending')),
  rating numeric(2, 1) not null check (rating >= 0 and rating <= 5),
  pages integer not null default 0,
  readers integer not null default 0,
  reviews integer not null default 0,
  description text not null,
  cover_color_start text not null,
  cover_color_end text not null,
  created_at timestamptz not null default now()
);

alter table public.books enable row level security;

drop policy if exists "Authenticated users can read books" on public.books;
create policy "Authenticated users can read books"
on public.books
for select
to authenticated
using (true);

insert into public.books (
  title,
  short_title,
  author,
  genre,
  section,
  rating,
  pages,
  readers,
  reviews,
  description,
  cover_color_start,
  cover_color_end
)
values
  (
    'The Psychology of Money',
    'Psychology of Money',
    'Morgan Housel',
    'Finance',
    'recommended',
    4.9,
    256,
    12480,
    643,
    'A practical guide to how emotion, behavior, and patience shape the way people build wealth over time.',
    '#8ea796',
    '#506759'
  ),
  (
    'How Innovation Works',
    'How Innovation Works',
    'Matt Ridley',
    'Business',
    'recommended',
    4.7,
    388,
    9830,
    412,
    'A lively explanation of how ideas grow through collaboration, iteration, and real-world experimentation.',
    '#f9d408',
    '#f0a900'
  ),
  (
    'Company of One',
    'Company of One',
    'Paul Jarvis',
    'Business',
    'recommended',
    4.8,
    320,
    12420,
    643,
    'A sharp business read about staying small on purpose and building a calmer, more intentional way of working.',
    '#e6e2de',
    '#b8b4af'
  ),
  (
    'Stupore e Tremori',
    'Stupore e Tremori',
    'Amelie Nothomb',
    'Memoir',
    'recommended',
    4.5,
    176,
    4180,
    188,
    'A vivid memoir about culture, work, and identity told with wit, discomfort, and piercing honesty.',
    '#6b3f2f',
    '#d5a851'
  ),
  (
    'The Bees',
    'The Bees',
    'Laline Paull',
    'Sci-Fi',
    'trending',
    4.4,
    352,
    5720,
    209,
    'A dark, imaginative hive-world novel that blends dystopian atmosphere with sharp social commentary.',
    '#18191f',
    '#4d4d1e'
  ),
  (
    'Real Help',
    'Real Help',
    'Ayodeji Awosika',
    'Self Growth',
    'trending',
    4.3,
    214,
    3450,
    122,
    'A direct self-improvement guide that focuses on discipline, consistency, and meaningful personal change.',
    '#f4f4f1',
    '#88898b'
  ),
  (
    'The Fact of a Body',
    'Fact of a Body',
    'Alexandria Marzano-Lesnevich',
    'Drama',
    'trending',
    4.8,
    336,
    6010,
    274,
    'A powerful blend of memoir and true crime that explores trauma, memory, and the search for justice.',
    '#8d2b25',
    '#d7b88f'
  ),
  (
    'The Room',
    'The Room',
    'Jonas Karlsson',
    'Fantasy',
    'trending',
    4.1,
    208,
    2640,
    97,
    'A surreal office tale where one mysterious room unravels routine, reason, and reality itself.',
    '#d9e4ef',
    '#98abc0'
  ),
  (
    'Through the Breaking',
    'Through the Breaking',
    'Cate Emond',
    'Education',
    'trending',
    4.2,
    284,
    1980,
    85,
    'An intimate coming-of-age story about resilience, healing, and finding language for complicated emotions.',
    '#f4d8d4',
    '#c99888'
  );
