import { supabase } from '../../lib/supabase';

// Fetch providers by region
export const fetchProvidersByRegion = async (region: string) => {
  const { data, error } = await supabase
    .from('providers')
    .select('*')
    .eq('region', region);
  
  if (error) {
    console.error('Error fetching providers:', error);
    return [];
  }
  return data;
};

// Fetch food donations by region
export const fetchFoodDonationsByRegion = async (region: string) => {
  const { data, error } = await supabase
    .from('food_donations')
    .select('*')
    .eq('region', region)
    .order('posted_at', { ascending: false });
  
  if (error) {
    console.error('Error fetching food donations:', error);
    return [];
  }
  return data;
};

// Create a food donation
export const createFoodDonation = async (donationData: any) => {
  const { data, error } = await supabase
    .from('food_donations')
    .insert([donationData])
    .select();

  if (error) {
    console.error('Error creating food donation:', error);
    throw error;
  }
  return data ? data[0] : null;
};

// Fetch NGOs by region
export const fetchNGOsByRegion = async (region: string) => {
  const { data, error } = await supabase
    .from('ngos')
    .select('*')
    .eq('region', region);
  
  if (error) {
    console.error('Error fetching NGOs:', error);
    return [];
  }
  return data;
};

// Create a new provider
export const createProvider = async (providerData: any) => {
  const { data, error } = await supabase
    .from('providers')
    .insert([providerData])
    .select();
    
  if (error) {
    console.error('Error creating provider:', error);
    throw error;
  }
  return data;
};

// Fetch a provider by phone number for login
export const getProviderByPhone = async (phone: string) => {
  const { data, error } = await supabase
    .from('providers')
    .select('*')
    .eq('phone', phone)
    .single();
    
  if (error && error.code !== 'PGRST116') { // PGRST116 is "no rows returned", which is fine for login checks
    console.error('Error fetching provider by phone:', error);
    return null;
  }
  
  return data;
};

// Map column names back to camelCase for the frontend (Since Supabase uses snake_case, but mockData used camelCase)
export const mapProviderToFrontend = (provider: any) => ({
  id: provider.id,
  name: provider.name,
  service: provider.service,
  region: provider.region,
  experience: provider.experience,
  rating: provider.rating,
  completedJobs: provider.completed_jobs,
  trustScore: provider.trust_score,
  price: provider.price,
  distance: provider.distance,
  available: provider.available,
  phone: provider.phone,
  imageUrl: provider.image_url,
  documents: {
    aadhar: provider.doc_aadhar,
    pan: provider.doc_pan,
    drivingLicense: provider.doc_driving_license
  }
});

export const mapDonationToFrontend = (donation: any) => ({
  id: donation.id,
  donorName: donation.donor_name,
  foodType: donation.food_type,
  quantity: donation.quantity,
  pickupTime: donation.pickup_time,
  location: donation.location,
  region: donation.region,
  status: donation.status,
  postedAt: donation.posted_at,
  distance: donation.distance
});

export const mapNGOToFrontend = (ngo: any) => ({
  id: ngo.id,
  name: ngo.name,
  region: ngo.region,
  contactPerson: ngo.contact_person,
  phone: ngo.phone,
  address: ngo.address,
  peopleServed: ngo.people_served,
  verified: ngo.verified,
  rating: ngo.rating
});

// Create a new booking
export const createBooking = async (bookingData: any) => {
  const otp = Math.floor(1000 + Math.random() * 9000).toString(); // Generate 4-digit OTP
  const newBooking = {
    ...bookingData,
    id: `BK-${Date.now()}`,
    otp,
    status: 'pending' // Initial status
  };

  const { data, error } = await supabase
    .from('app_bookings')
    .insert([newBooking])
    .select()
    .single();

  if (error) {
    console.error('Error creating booking:', error);
    throw error;
  }
  return data;
};

// --- BLOOD DONATIONS ---

export const createBloodDonation = async (donationData: any) => {
  const { data, error } = await supabase
    .from('app_blood_donations')
    .insert([donationData])
    .select();

  if (error) {
    console.error('Error creating blood donation request:', error);
    throw error;
  }
  return data ? data[0] : null;
};

export const fetchUrgentBloodDonations = async () => {
  const { data, error } = await supabase
    .from('app_blood_donations')
    .select('*')
    .in('status', ['active'])
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching urgent blood donations:', error);
    return [];
  }
  return data || [];
};

// Update an existing booking's status
export const updateBookingStatus = async (bookingId: string, status: string) => {
  const { data, error } = await supabase
    .from('app_bookings')
    .update({ status })
    .eq('id', bookingId)
    .select()
    .single();

  if (error) {
    console.error('Error updating booking status:', error);
    throw error;
  }
  return data;
};

// Fetch bookings for a specific provider
export const getProviderBookings = async (providerId: string) => {
  const { data, error } = await supabase
    .from('app_bookings')
    .select('*')
    .eq('provider_id', providerId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching provider bookings:', error);
    return [];
  }
  return data;
};

// Fetch active booking for a customer
export const getCustomerActiveBooking = async (customerId: string) => {
    const { data, error } = await supabase
      .from('app_bookings')
      .select('*')
      .eq('customer_id', customerId)
      .not('status', 'in', '("completed","cancelled")')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
  
    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching customer booking:', error);
      return null;
    }
    return data;
  };
