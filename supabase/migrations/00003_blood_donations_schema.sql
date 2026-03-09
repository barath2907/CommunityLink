-- Create Blood Donations table
CREATE TABLE IF NOT EXISTS app_blood_donations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    requester_name TEXT NOT NULL,
    requester_phone TEXT NOT NULL,
    blood_group TEXT NOT NULL,
    location TEXT NOT NULL,
    hospital_name TEXT,
    urgency TEXT NOT NULL DEFAULT 'high', -- 'high', 'critical'
    units_required INTEGER DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'active', -- 'active', 'fulfilled', 'cancelled'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Note: RLS policies for local testing (Full public access)
ALTER TABLE app_blood_donations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Enable public access for select app_blood_donations" ON app_blood_donations FOR SELECT USING (true);
CREATE POLICY "Enable public access for insert app_blood_donations" ON app_blood_donations FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable public access for update app_blood_donations" ON app_blood_donations FOR UPDATE USING (true);

-- Enable Realtime for blood donations table
alter publication supabase_realtime add table app_blood_donations;
