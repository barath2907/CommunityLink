-- Create Food Donors table (for login/registration)
CREATE TABLE IF NOT EXISTS food_donors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    phone TEXT UNIQUE NOT NULL,
    email TEXT,
    region TEXT NOT NULL DEFAULT 'Chennai',
    address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE food_donors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Enable public select food_donors" ON food_donors FOR SELECT USING (true);
CREATE POLICY "Enable public insert food_donors" ON food_donors FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable public update food_donors" ON food_donors FOR UPDATE USING (true);

-- Create NGOs table (for login/registration)
CREATE TABLE IF NOT EXISTS app_ngos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    phone TEXT UNIQUE NOT NULL,
    email TEXT,
    organization TEXT,
    region TEXT NOT NULL DEFAULT 'Chennai',
    address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE app_ngos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Enable public select app_ngos" ON app_ngos FOR SELECT USING (true);
CREATE POLICY "Enable public insert app_ngos" ON app_ngos FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable public update app_ngos" ON app_ngos FOR UPDATE USING (true);
