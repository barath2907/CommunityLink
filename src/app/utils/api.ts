import { projectId, publicAnonKey } from '/utils/supabase/info';

const API_BASE_URL = `https://${projectId}.supabase.co/functions/v1/make-server-7b620cf6`;

// Get stored auth token
export const getAuthToken = (): string | null => {
  return localStorage.getItem('auth_token');
};

// Set auth token
export const setAuthToken = (token: string) => {
  localStorage.setItem('auth_token', token);
};

// Clear auth token
export const clearAuthToken = () => {
  localStorage.removeItem('auth_token');
  localStorage.removeItem('user_data');
};

// Get stored user data
export const getUserData = () => {
  const data = localStorage.getItem('user_data');
  return data ? JSON.parse(data) : null;
};

// Set user data
export const setUserData = (user: any) => {
  localStorage.setItem('user_data', JSON.stringify(user));
};

// Make API request
const apiRequest = async (
  endpoint: string,
  options: RequestInit = {}
): Promise<any> => {
  const userToken = getAuthToken();
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    // Always include the Supabase anon key for Edge Functions
    'Authorization': `Bearer ${publicAnonKey}`,
    ...options.headers,
  };

  // Override with user token if available (for authenticated endpoints)
  if (userToken && (
      endpoint.includes('/bookings') || 
      endpoint.includes('/food-donations') || 
      endpoint.includes('/provider-registration')
  )) {
    headers['Authorization'] = `Bearer ${userToken}`;
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `API Error: ${response.status}`);
    }

    return data;
  } catch (error: any) {
    console.error(`API Request Error (${endpoint}):`, error);
    throw error;
  }
};

// AUTH API
export const api = {
  // Send OTP
  sendOTP: async (phone: string, role: string = 'customer') => {
    try {
      return await apiRequest('/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ phone, role }),
      });
    } catch (error: any) {
      // If backend fails, provide fallback mock OTP
      console.warn('Backend OTP send failed, using frontend fallback mock mode:', error.message);
      const mockOTP = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Store OTP locally for verification
      const otpData = {
        otp: mockOTP,
        phone,
        role,
        expiresAt: Date.now() + 10 * 60 * 1000
      };
      localStorage.setItem(`mock_otp:${phone}`, JSON.stringify(otpData));
      
      return {
        success: true,
        message: `OTP sent (Mock mode - use: ${mockOTP})`,
        otp: mockOTP,
        mockMode: true
      };
    }
  },

  // Verify OTP
  verifyOTP: async (phone: string, otp: string, name?: string, role?: string) => {
    // Check if we're in frontend mock mode
    const mockOTPData = localStorage.getItem(`mock_otp:${phone}`);
    
    if (mockOTPData) {
      const stored = JSON.parse(mockOTPData);
      
      if (stored.otp !== otp) {
        throw new Error('Invalid OTP');
      }
      
      if (Date.now() > stored.expiresAt) {
        localStorage.removeItem(`mock_otp:${phone}`);
        throw new Error('OTP expired');
      }
      
      // Clean up
      localStorage.removeItem(`mock_otp:${phone}`);
      
      // Create mock user session
      const mockUser = {
        id: `USER-MOCK-${Date.now()}`,
        phone,
        name: name || 'User',
        role: role || stored.role || 'customer',
        createdAt: new Date().toISOString(),
        active: true,
        mockMode: true
      };
      
      const mockToken = btoa(JSON.stringify({
        userId: mockUser.id,
        phone,
        exp: Date.now() + 30 * 24 * 60 * 60 * 1000
      }));
      
      return {
        success: true,
        token: mockToken,
        user: mockUser,
        mockMode: true
      };
    }
    
    // Use backend if not in mock mode
    return await apiRequest('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ phone, otp, name, role }),
    });
  },

  verifyToken: async () => {
    return apiRequest('/auth/verify-token', {
      method: 'POST',
    });
  },

  logout: () => {
    clearAuthToken();
  },
};

// Providers API
export const providersAPI = {
  getProviders: async (params: {
    region: string;
    service?: string;
    lat?: number;
    lng?: number;
  }) => {
    const queryParams = new URLSearchParams();
    queryParams.append('region', params.region);
    if (params.service) queryParams.append('service', params.service);
    if (params.lat) queryParams.append('lat', params.lat.toString());
    if (params.lng) queryParams.append('lng', params.lng.toString());

    return apiRequest(`/providers?${queryParams.toString()}`);
  },
};

// Bookings API
export const bookingsAPI = {
  createBooking: async (bookingData: any) => {
    return apiRequest('/bookings', {
      method: 'POST',
      body: JSON.stringify(bookingData),
    });
  },

  getBooking: async (bookingId: string) => {
    return apiRequest(`/bookings/${bookingId}`);
  },

  updateLocation: async (bookingId: string, lat: number, lng: number) => {
    return apiRequest(`/bookings/${bookingId}/location`, {
      method: 'PUT',
      body: JSON.stringify({ lat, lng }),
    });
  },
};

// Food Donations API
export const foodAPI = {
  createDonation: async (donationData: any) => {
    return apiRequest('/food-donations', {
      method: 'POST',
      body: JSON.stringify(donationData),
    });
  },

  getDonations: async (params: {
    region: string;
    lat?: number;
    lng?: number;
  }) => {
    const queryParams = new URLSearchParams();
    queryParams.append('region', params.region);
    if (params.lat) queryParams.append('lat', params.lat.toString());
    if (params.lng) queryParams.append('lng', params.lng.toString());

    return apiRequest(`/food-donations?${queryParams.toString()}`);
  },
};

// Provider Registration API
export const registrationAPI = {
  registerProvider: async (registrationData: any) => {
    return apiRequest('/provider-registration', {
      method: 'POST',
      body: JSON.stringify(registrationData),
    });
  },

  confirmPayment: async (registrationId: string, paymentId: string, upiId: string) => {
    return apiRequest(`/provider-registration/${registrationId}/confirm-payment`, {
      method: 'POST',
      body: JSON.stringify({ paymentId, upiId }),
    });
  },
};