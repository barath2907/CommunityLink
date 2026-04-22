import { projectId, publicAnonKey } from '../../../utils/supabase/info';

const API_BASE_URL = projectId 
  ? `https://${projectId}.supabase.co/functions/v1/make-server-7b620cf6`
  : '';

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
  if (!API_BASE_URL) {
    const errorMsg = "API Configuration Error: projectId is missing or undefined.";
    console.error(errorMsg);
    throw new Error(errorMsg);
  }

  const userToken = getAuthToken();
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'apikey': publicAnonKey || '',
    'Authorization': `Bearer ${publicAnonKey || ''}`,
    ...(options.headers as Record<string, string>),
  };

  // Override with user token if available (for authenticated endpoints)
  if (userToken && (
      endpoint.includes('/bookings') || 
      endpoint.includes('/food-donations') || 
      endpoint.includes('/provider-registration')
  )) {
    headers['Authorization'] = `Bearer ${userToken}`;
  }

  const url = `${API_BASE_URL}${endpoint}`;
  
  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      let errorData;
      try {
        errorData = await response.json();
      } catch {
        errorData = { error: `HTTP ${response.status}: ${response.statusText}` };
      }
      throw new Error(errorData.error || `API Error: ${response.status}`);
    }

    return await response.json();
  } catch (error: any) {
    console.error(`API Request Error (${url}):`, error);
    // Provide a more descriptive error if it's a TypeError (likely network/URL related)
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      throw new Error("Network error or invalid API URL. Please check your internet connection.");
    }
    throw error;
  }
};

// AUTH API
export const api = {
  // Send OTP (Mock Mode for stability)
  sendOTP: async (phone: string, role: string = 'customer') => {
    console.log('[API] Mock OTP triggered for:', phone);
    const mockOTP = "123456"; 
    const otpData = {
      otp: mockOTP,
      phone,
      role,
      expiresAt: Date.now() + 10 * 60 * 1000
    };
    localStorage.setItem(`mock_otp:${phone}`, JSON.stringify(otpData));
    
    return {
      success: true,
      message: `OTP sent (MOCK MODE - use: ${mockOTP})`,
      otp: mockOTP,
      mockMode: true
    };
  },

  // Verify OTP (Mock Mode for stability)
  verifyOTP: async (phone: string, otp: string, name?: string, role?: string) => {
    const mockOTPData = localStorage.getItem(`mock_otp:${phone}`);
    
    if (mockOTPData) {
      const stored = JSON.parse(mockOTPData);
      if (stored.otp === otp) {
        localStorage.removeItem(`mock_otp:${phone}`);
        return {
          success: true,
          token: 'mock-token-' + Date.now(),
          user: {
            id: `MOCK-${phone}`,
            phone,
            name: name || 'User',
            role: role || stored.role || 'customer'
          },
          mockMode: true
        };
      }
    }
    
    throw new Error('Invalid or expired OTP');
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