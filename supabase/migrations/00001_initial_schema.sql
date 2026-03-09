-- SQL Schema for CommunityLink Realtime Database

-- 1. Providers Table
CREATE TABLE IF NOT EXISTS providers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  service TEXT NOT NULL,
  region TEXT NOT NULL,
  experience INTEGER DEFAULT 0,
  rating DECIMAL(3, 1) DEFAULT 0.0,
  completed_jobs INTEGER DEFAULT 0,
  trust_score TEXT CHECK (trust_score IN ('green', 'yellow', 'red')),
  price INTEGER DEFAULT 0,
  distance TEXT,
  available BOOLEAN DEFAULT true,
  phone TEXT,
  image_url TEXT,
  doc_aadhar BOOLEAN DEFAULT false,
  doc_pan BOOLEAN DEFAULT false,
  doc_driving_license BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Food Donors Table
CREATE TABLE IF NOT EXISTS food_donors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  region TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  total_donations INTEGER DEFAULT 0,
  rating DECIMAL(3, 1) DEFAULT 0.0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. NGOs Table
CREATE TABLE IF NOT EXISTS ngos (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  region TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  people_served INTEGER DEFAULT 0,
  verified BOOLEAN DEFAULT false,
  rating DECIMAL(3, 1) DEFAULT 0.0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Users Table
CREATE TABLE IF NOT EXISTS app_users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT,
  role TEXT CHECK (role IN ('customer', 'provider', 'foodDonor', 'ngo')),
  region TEXT NOT NULL,
  joined_date TIMESTAMP WITH TIME ZONE,
  active BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Food Donations Table
CREATE TABLE IF NOT EXISTS food_donations (
  id TEXT PRIMARY KEY,
  donor_name TEXT NOT NULL,
  food_type TEXT NOT NULL,
  quantity TEXT NOT NULL,
  pickup_time TIMESTAMP WITH TIME ZONE NOT NULL,
  location TEXT NOT NULL,
  region TEXT NOT NULL,
  status TEXT CHECK (status IN ('available', 'picked', 'expired')),
  posted_at TIMESTAMP WITH TIME ZONE,
  distance TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS (Row Level Security) - For Now, simply allow public read/write to emulate the mock data access easily
-- Please update these policies later for production!
ALTER TABLE providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE food_donors ENABLE ROW LEVEL SECURITY;
ALTER TABLE ngos ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE food_donations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable public access for select providers" ON providers FOR SELECT USING (true);
CREATE POLICY "Enable public access for insert providers" ON providers FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable public access for update providers" ON providers FOR UPDATE USING (true);
CREATE POLICY "Enable public access for delete providers" ON providers FOR DELETE USING (true);

CREATE POLICY "Enable public access for select food_donors" ON food_donors FOR SELECT USING (true);
CREATE POLICY "Enable public access for insert food_donors" ON food_donors FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable public access for update food_donors" ON food_donors FOR UPDATE USING (true);
CREATE POLICY "Enable public access for delete food_donors" ON food_donors FOR DELETE USING (true);

CREATE POLICY "Enable public access for select ngos" ON ngos FOR SELECT USING (true);
CREATE POLICY "Enable public access for insert ngos" ON ngos FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable public access for update ngos" ON ngos FOR UPDATE USING (true);
CREATE POLICY "Enable public access for delete ngos" ON ngos FOR DELETE USING (true);

CREATE POLICY "Enable public access for select app_users" ON app_users FOR SELECT USING (true);
CREATE POLICY "Enable public access for insert app_users" ON app_users FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable public access for update app_users" ON app_users FOR UPDATE USING (true);
CREATE POLICY "Enable public access for delete app_users" ON app_users FOR DELETE USING (true);

CREATE POLICY "Enable public access for select food_donations" ON food_donations FOR SELECT USING (true);
CREATE POLICY "Enable public access for insert food_donations" ON food_donations FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable public access for update food_donations" ON food_donations FOR UPDATE USING (true);
CREATE POLICY "Enable public access for delete food_donations" ON food_donations FOR DELETE USING (true);

-- Enable Realtime for all tables
alter publication supabase_realtime add table providers;
alter publication supabase_realtime add table food_donors;
alter publication supabase_realtime add table ngos;
alter publication supabase_realtime add table app_users;
alter publication supabase_realtime add table food_donations;
