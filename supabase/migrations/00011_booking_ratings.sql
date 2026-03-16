-- Add rating and review columns to app_bookings table
ALTER TABLE public.app_bookings 
ADD COLUMN IF NOT EXISTS rating INTEGER CHECK (rating >= 1 AND rating <= 5),
ADD COLUMN IF NOT EXISTS review_comment TEXT;
