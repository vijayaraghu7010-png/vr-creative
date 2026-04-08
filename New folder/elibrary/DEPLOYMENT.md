# Deployment Guide

## What is already done

- Next.js app structure
- Supabase auth integration
- Admin bootstrap script
- Book CRUD, favorites, bookmarks, reading progress, and profile analytics
- PDF reader with resume support
- OpenAI summary and Q&A endpoints

## Required credentials

Add these to `.env.local` for local use and to your hosting provider for production:

- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ADMIN_EMAIL`
- `ADMIN_USERNAME`
- `ADMIN_PASSWORD`
- `OPENAI_API_KEY`

## Supabase setup

1. Create a Supabase project
2. Run these SQL files in order:
   - `supabase/migrations/20260405103000_auth_profiles.sql`
   - `supabase/migrations/20260405112000_books_reader_ai.sql`
3. In Supabase Auth:
   - enable Email auth
   - enable Google provider
   - enable Apple provider if you have Apple credentials
4. Add redirect URLs:
   - local: `http://localhost:3000/auth/callback`
   - production: `https://YOUR_DOMAIN/auth/callback`
5. Run `npm run bootstrap:admin`

## Vercel deployment

1. Push the project to GitHub
2. Import the repo into Vercel
3. Add all environment variables from the list above
4. Set `NEXT_PUBLIC_SITE_URL` to your production domain
5. Deploy

## Post-deploy checks

- Admin login works with username alias `VR`
- Email/password signup works
- Google OAuth returns to `/auth/callback`
- Apple OAuth returns to `/auth/callback`
- Admin can upload a cover image and PDF
- Reader resumes from the last scroll position
- Bookmarks save and jump correctly
- Favorite toggles work
- OpenAI summary generation works
- OpenAI Q&A works
