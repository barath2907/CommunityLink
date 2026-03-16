-- Migration to create Emergency SOS alerts table
CREATE TABLE IF NOT EXISTS public.app_emergency_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    user_role TEXT NOT NULL,
    region TEXT NOT NULL,
    location_lat DECIMAL,
    location_lng DECIMAL,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'resolved')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.app_emergency_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable public access for select app_emergency_alerts" ON public.app_emergency_alerts FOR SELECT USING (true);
CREATE POLICY "Enable public access for insert app_emergency_alerts" ON public.app_emergency_alerts FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable public access for update app_emergency_alerts" ON public.app_emergency_alerts FOR UPDATE USING (true);

-- Enable Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE app_emergency_alerts;
