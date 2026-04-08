# BookBase

Static frontend plus an Express REST API on Vercel, backed by Supabase Auth, Postgres, and Storage.

## Local setup

1. Copy `.env.example` to `.env`.
2. Fill in your Supabase project values.
3. Install dependencies:

```bash
npm install
```

4. Apply Supabase SQL in this order:
   - `supabase/schema.sql`
   - `supabase/storage.sql`
   - `supabase/admin-promotion.sql` after replacing the email
5. Enable Google provider and add these redirect URLs in Supabase Auth:
   - `http://localhost:3000/auth-callback.html`
   - `https://your-vercel-domain.vercel.app/auth-callback.html`
6. Start the app:

```bash
npm run dev
```

## Required environment variables

- `APP_URL`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_JWKS_URL`

## Vercel deployment

1. Link the project:

```bash
vercel link
```

2. Add the environment variables:

```bash
vercel env add APP_URL
vercel env add SUPABASE_URL
vercel env add SUPABASE_ANON_KEY
vercel env add SUPABASE_SERVICE_ROLE_KEY
vercel env add SUPABASE_JWKS_URL
```

3. Deploy:

```bash
vercel --prod
```

## Default behavior

- New accounts are created as `user`.
- Admins are invite-only and must be promoted in `public.users`.
- Covers, inline images, and optional files use public Supabase Storage buckets.
- Rich text and image blocks are stored in `public.book_content_blocks`.

## Important routes

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/auth/google/start`
- `GET /api/auth/me`
- `GET /api/books`
- `GET /api/books/:id`
- `POST /api/books`
- `PUT /api/books/:id`
- `DELETE /api/books/:id`
- `GET /api/reading-progress`
- `GET /api/reading-progress/:bookId`
- `PUT /api/reading-progress/:bookId`
- `POST /api/uploads/image`
