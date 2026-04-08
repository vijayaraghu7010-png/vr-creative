Supabase setup for Moonlit Shelf

1. Create a new Supabase project.
2. Open the SQL editor and run `supabase/schema.sql`.
3. In Supabase Authentication, create at least one email/password user.
4. Copy `.env.example` to `.env`.
5. Fill in:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
6. Start the app with `npm start`.
7. Open `http://localhost:3000/login.html`.

Notes

- The app reads books from the `public.books` table.
- The backend uses Supabase Auth for login and keeps a local app session token in memory.
- The `books` table is readable by authenticated users through Row Level Security.
