-- Migration to create the verification_photos storage bucket
-- Enable storage schema updates
insert into storage.buckets (id, name, public) 
values ('verification_photos', 'verification_photos', true)
on conflict (id) do nothing;

-- Set up RLS policies for the verification_photos bucket
-- Policy for inserting (uploading) photos - allow authenticated users (or anyone for this MVP if no strict auth is implemented)
create policy "Allow inserts to verification_photos"
on storage.objects for insert
to public 
with check ( bucket_id = 'verification_photos' );

-- Policy for reading (downloading/viewing) photos - allow public access since they are public profiles
create policy "Allow public read to verification_photos"
on storage.objects for select
to public
using ( bucket_id = 'verification_photos' );

-- Policy for updating/deleting - allow public for demo mode
create policy "Allow updates to verification_photos"
on storage.objects for update
to public
using ( bucket_id = 'verification_photos' );

create policy "Allow deletes to verification_photos"
on storage.objects for delete
to public
using ( bucket_id = 'verification_photos' );
