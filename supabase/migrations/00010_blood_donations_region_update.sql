-- Migration to enhance blood donation requests with region and requester info
ALTER TABLE public.app_blood_donations 
ADD COLUMN IF NOT EXISTS region TEXT,
ADD COLUMN IF NOT EXISTS requester_id TEXT,
ADD COLUMN IF NOT EXISTS requester_role TEXT;

-- Update RLS if necessary (currently enabled for public select/insert/update)
-- No changes needed if we're keeping it open for the MVP as per existing migrations
