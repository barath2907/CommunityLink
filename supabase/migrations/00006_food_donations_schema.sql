-- Create Food Donations table
CREATE TABLE IF NOT EXISTS food_donations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    donor_name TEXT NOT NULL,
    food_type TEXT NOT NULL,
    quantity TEXT NOT NULL,
    pickup_time TIMESTAMP WITH TIME ZONE,
    location TEXT,
    region TEXT NOT NULL DEFAULT 'Chennai',
    status TEXT NOT NULL DEFAULT 'available', -- 'available', 'picked', 'expired'
    ngo_name TEXT,
    picked_at TIMESTAMP WITH TIME ZONE,
    posted_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS and public policies
ALTER TABLE food_donations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Enable public select food_donations" ON food_donations FOR SELECT USING (true);
CREATE POLICY "Enable public insert food_donations" ON food_donations FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable public update food_donations" ON food_donations FOR UPDATE USING (true);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE food_donations;
