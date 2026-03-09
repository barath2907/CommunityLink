-- SQL Schema for CommunityLink Realtime Bookings

CREATE TABLE IF NOT EXISTS app_bookings (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  provider_id TEXT NOT NULL,
  service TEXT NOT NULL,
  provider_name TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  booking_type TEXT CHECK (booking_type IN ('quick', 'scheduled')),
  status TEXT CHECK (status IN ('pending', 'accepted', 'arriving', 'in_progress', 'completed', 'cancelled')),
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  address TEXT NOT NULL,
  problem_description TEXT,
  total_price INTEGER DEFAULT 0,
  otp TEXT NOT NULL,
  customer_location_lat DECIMAL,
  customer_location_lng DECIMAL,
  provider_location_lat DECIMAL,
  provider_location_lng DECIMAL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Note: In a real app we'd have strict RLS, for this demo we allow public
ALTER TABLE app_bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable public access for select app_bookings" ON app_bookings FOR SELECT USING (true);
CREATE POLICY "Enable public access for insert app_bookings" ON app_bookings FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable public access for update app_bookings" ON app_bookings FOR UPDATE USING (true);
CREATE POLICY "Enable public access for delete app_bookings" ON app_bookings FOR DELETE USING (true);

-- Enable Realtime for bookings table
alter publication supabase_realtime add table app_bookings;
