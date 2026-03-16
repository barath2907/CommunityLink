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

// Update food donation status (picked, expired, etc.)
export const updateFoodDonationStatus = async (id: string, status: string, ngoName?: string) => {
  // First, update just the status (this column is guaranteed to exist)
  const { data, error } = await supabase
    .from('food_donations')
    .update({ status })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Error updating food donation status:', error);
    throw error;
  }

  // Try to update optional columns (ngo_name, picked_at) - won't break if columns don't exist
  if (ngoName || status === 'picked') {
    const extraData: any = {};
    if (ngoName) extraData.ngo_name = ngoName;
    if (status === 'picked') extraData.picked_at = new Date().toISOString();

    await supabase
      .from('food_donations')
      .update(extraData)
      .eq('id', id)
      .then(({ error: extraError }) => {
        if (extraError) console.warn('Optional columns (ngo_name/picked_at) may not exist:', extraError.message);
      });
  }

  return data;
};

// Fetch NGOs by region
export const fetchNGOsByRegion = async (region: string) => {
  const { data, error } = await supabase
    .from('app_ngos')
    .select('*')
    .eq('region', region);

  if (error) {
    console.error('Error fetching NGOs:', error);
    return [];
  }
  return data;
};

// --- FOOD DONORS ---

export const getDonorByPhone = async (phone: string) => {
  const { data, error } = await supabase
    .from('food_donors')
    .select('*')
    .eq('phone', phone)
    .single();

  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching donor by phone:', error);
    return null;
  }
  return data;
};

export const createDonor = async (donorData: any) => {
  const { data, error } = await supabase
    .from('food_donors')
    .insert([donorData])
    .select()
    .single();

  if (error) {
    console.error('Error creating donor:', error);
    throw error;
  }
  return data;
};

// --- NGOs ---

export const getNGOByPhone = async (phone: string) => {
  const { data, error } = await supabase
    .from('app_ngos')
    .select('*')
    .eq('phone', phone)
    .single();

  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching NGO by phone:', error);
    return null;
  }
  return data;
};

export const createNGO = async (ngoData: any) => {
  const { data, error } = await supabase
    .from('app_ngos')
    .insert([ngoData])
    .select()
    .single();

  if (error) {
    console.error('Error creating NGO:', error);
    throw error;
  }
  return data;
};

// --- CUSTOMERS ---

export const getCustomerByPhone = async (phone: string) => {
  const { data, error } = await supabase
    .from('app_customers')
    .select('*')
    .eq('mobile_number', phone)
    .single();

  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching customer by phone:', error);
    return null;
  }
  return data;
};

export const createCustomer = async (customerData: any) => {
  const { data, error } = await supabase
    .from('app_customers')
    .insert([customerData])
    .select()
    .single();

  if (error) {
    console.error('Error creating customer:', error);
    throw error;
  }
  return data;
};

// Upload a provider profile photo to Supabase Storage
export const uploadProviderPhoto = async (file: File, providerId: string) => {
  try {
    const fileExt = file.name.split('.').pop();
    const fileName = `${providerId}-${Math.random()}.${fileExt}`;
    const filePath = `profile-photos/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('provider_documents') // reusing documents bucket or a general media bucket if it exists. Assuming provider_documents exists from previous logic context
      .upload(filePath, file);

    if (uploadError) {
      console.error('Error uploading photo:', uploadError);
      return null;
    }

    const { data } = supabase.storage
      .from('provider_documents')
      .getPublicUrl(filePath);

    return data.publicUrl;
  } catch (err) {
    console.error('Failed to upload photo to storage:', err);
    return null;
  }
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

// Calculate Haversine distance between two coordinates in kilometers
const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// Fetch nearby online providers
export const fetchNearbyOnlineProviders = async (customerLat: number, customerLng: number, radiusKm: number = 50) => {
  const { data: providers, error } = await supabase
    .from('providers')
    .select('*')
    .eq('is_online', true);

  if (error) {
    console.error('Error fetching online providers:', error);
    return [];
  }

  // Filter and sort by distance using local calculation
  const nearbyProviders = providers
    .map(provider => {
      // Use actual GPS coordinates from the provider record
      const pLat = provider.lat || 13.0827;
      const pLng = provider.lng || 80.2707;
      
      const distance = calculateDistance(customerLat, customerLng, pLat, pLng);
      return { ...provider, distance, lat: pLat, lng: pLng };
    })
    .filter(provider => provider.distance <= radiusKm)
    .sort((a, b) => a.distance - b.distance);

  return nearbyProviders.map(mapProviderToFrontend);
};

// Map column names back to camelCase for the frontend (Since Supabase uses snake_case, but mockData used camelCase)
export const mapProviderToFrontend = (provider: any) => ({
  id: provider.id,
  name: provider.name,
  service: provider.service,
  region: provider.region,
  city: provider.city,
  address: provider.address,
  experience: provider.experience,
  rating: provider.rating,
  totalJobs: provider.completed_jobs || 42,
  completedJobs: provider.completed_jobs,
  distance: typeof provider.distance === 'number' ? `${provider.distance.toFixed(1)} km away` : (provider.distance || '1.2 km away'),
  about: provider.about || 'A highly skilled professional ready to deliver top quality service.',
  is_online: provider.is_online,
  live_photo_url: provider.live_photo_url,
  trustScore: provider.trust_score,
  price: provider.price,
  available: provider.available,
  phone: provider.phone,
  imageUrl: provider.image_url,
  documentUrls: provider.document_urls,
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

  console.log(`[API] createBooking: Generated OTP ${otp} for booking ${newBooking.id}`, newBooking);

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
    .insert([{
      requester_name: donationData.requester_name,
      requester_phone: donationData.requester_phone,
      blood_group: donationData.blood_group,
      location: donationData.location,
      hospital_name: donationData.hospital_name,
      urgency: donationData.urgency || 'high',
      units_required: donationData.units_required || 1,
      status: 'active',
      region: donationData.region,
      requester_id: donationData.requester_id,
      requester_role: donationData.requester_role
    }])
    .select();

  if (error) {
    console.error('Error creating blood donation request:', error);
    throw error;
  }
  return data ? data[0] : null;
};

export const fetchUrgentBloodDonations = async (region?: string) => {
  let query = supabase
    .from('app_blood_donations')
    .select('*')
    .eq('status', 'active');
  
  if (region) {
    query = query.eq('region', region);
  }

  const { data, error } = await query.order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching urgent blood donations:', error);
    return [];
  }
  return data || [];
};

export const acceptBloodDonation = async (id: string) => {
  const { data, error } = await supabase
    .from('app_blood_donations')
    .update({ status: 'fulfilled' })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw error;
  }
  return data;
};

/**
 * Submits a rating for a completed booking and updates provider statistics.
 * @param bookingId The ID of the booking to rate.
 * @param providerId The ID of the provider to rate.
 * @param rating The star rating (1-5).
 * @param comment Optional review comment.
 */
export const submitBookingRating = async (bookingId: string, providerId: string, rating: number, comment?: string) => {
  try {
    // 1. Update the booking with the rating and comment
    const { error: bookingError } = await supabase
      .from('app_bookings')
      .update({
        rating,
        review_comment: comment
      })
      .eq('id', bookingId);

    if (bookingError) throw bookingError;

    // 2. Fetch current provider stats
    const { data: provider, error: providerFetchError } = await supabase
      .from('providers')
      .select('rating, completed_jobs')
      .eq('id', providerId)
      .single();

    if (providerFetchError) {
      if (providerFetchError.code === 'PGRST116') {
        console.warn('Provider not found in DB (likely mock provider). Skipping stats update.');
        return { success: true, warning: 'Booking rated, but provider stats not updated (mock provider)' };
      }
      throw providerFetchError;
    }

    // 3. Calculate new stats
    const oldJobs = provider.completed_jobs || 0;
    const oldRating = Number(provider.rating) || 0;
    
    const newJobs = oldJobs + 1;
    const newRating = ((oldRating * oldJobs) + rating) / newJobs;

    // 4. Update provider table
    const { error: providerUpdateError } = await supabase
      .from('providers')
      .update({
        completed_jobs: newJobs,
        rating: Number(newRating.toFixed(1))
      })
      .eq('id', providerId);

    if (providerUpdateError) throw providerUpdateError;

    return { success: true };
  } catch (error) {
    console.error('Error submitting rating:', error);
    throw error;
  }
};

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

// Update booking status AND write provider GPS coordinates (called when provider starts journey)
export const updateBookingWithProviderLocation = async (
  bookingId: string,
  status: string,
  providerLat: number,
  providerLng: number
) => {
  const { data, error } = await supabase
    .from('app_bookings')
    .update({
      status,
      provider_location_lat: providerLat,
      provider_location_lng: providerLng,
    })
    .eq('id', bookingId)
    .select()
    .single();

  if (error) {
    console.error('Error updating booking with provider location:', error);
    throw error;
  }
  return data;
};

/**
 * Updates only the provider coordinates for an active booking.
 * Used for high-frequency real-time tracking updates.
 */
export const updateBookingCoordinates = async (bookingId: string, lat: number, lng: number) => {
  const { error } = await supabase
    .from('app_bookings')
    .update({
      provider_location_lat: lat,
      provider_location_lng: lng,
    })
    .eq('id', bookingId);

  if (error) {
    console.error('Error updating booking coordinates:', error);
    throw error;
  }
};

/**
 * Emergency SOS Functions
 */

export const createEmergencyAlert = async (alertData: any) => {
  const { data, error } = await supabase
    .from('app_emergency_alerts')
    .insert([alertData])
    .select();

  if (error) {
    console.error('Error creating emergency alert:', error);
    throw error;
  }
  return data ? data[0] : null;
};

export const fetchActiveEmergencyAlerts = async (region: string) => {
  const { data, error } = await supabase
    .from('app_emergency_alerts')
    .select('*')
    .eq('region', region)
    .eq('status', 'active')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching emergency alerts:', error);
    return [];
  }
  return data;
};

export const resolveEmergencyAlert = async (alertId: string) => {
  const { error } = await supabase
    .from('app_emergency_alerts')
    .update({ status: 'resolved' })
    .eq('id', alertId);

  if (error) {
    console.error('Error resolving emergency alert:', error);
    throw error;
  }
};
