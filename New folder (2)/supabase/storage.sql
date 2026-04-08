insert into storage.buckets (id, name, public)
values
  ('book-covers', 'book-covers', true),
  ('book-images', 'book-images', true),
  ('book-files', 'book-files', true)
on conflict (id) do nothing;

drop policy if exists "authenticated users can read book covers" on storage.objects;
create policy "authenticated users can read book covers"
on storage.objects
for select
to authenticated
using (bucket_id = 'book-covers');

drop policy if exists "authenticated users can read book images" on storage.objects;
create policy "authenticated users can read book images"
on storage.objects
for select
to authenticated
using (bucket_id = 'book-images');

drop policy if exists "authenticated users can read book files" on storage.objects;
create policy "authenticated users can read book files"
on storage.objects
for select
to authenticated
using (bucket_id = 'book-files');
