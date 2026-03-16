-- SQL Schema for App Customers

CREATE TABLE IF NOT EXISTS app_customers (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  mobile_number TEXT UNIQUE NOT NULL,
  address TEXT NOT NULL,
  city_region TEXT NOT NULL,
  email TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS (Row Level Security) - For Now, simply allow public read/write to emulate the mock data access easily
-- Please update these policies later for production!
ALTER TABLE app_customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable public access for select app_customers" ON app_customers FOR SELECT USING (true);
CREATE POLICY "Enable public access for insert app_customers" ON app_customers FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable public access for update app_customers" ON app_customers FOR UPDATE USING (true);
CREATE POLICY "Enable public access for delete app_customers" ON app_customers FOR DELETE USING (true);

-- Enable Realtime for customers table
alter publication supabase_realtime add table app_customers;
