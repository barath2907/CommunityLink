-- Migration: Add status and verification photo columns for providers

-- Add columns to the providers table
ALTER TABLE public.providers
ADD COLUMN IF NOT EXISTS is_online BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS live_photo_url TEXT;

-- Add verification column to the app_bookings table
ALTER TABLE public.app_bookings
ADD COLUMN IF NOT EXISTS work_start_photo_url TEXT;

-- Create Storage bucket for verification photos
INSERT INTO storage.buckets (id, name, public) 
VALUES ('verification_photos', 'verification_photos', true)
ON CONFLICT (id) DO NOTHING;

-- Set up basic public access policy for the bucket
-- Allow anyone to upload
CREATE POLICY "Allow public uploads to verification_photos"
ON storage.objects FOR INSERT
TO public
WITH CHECK (bucket_id = 'verification_photos');

-- Allow anyone to read
CREATE POLICY "Allow public read access to verification_photos"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'verification_photos');
