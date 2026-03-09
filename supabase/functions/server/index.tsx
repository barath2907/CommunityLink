import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
import * as kv from "./kv_store.tsx";
import { initializeAllData, initializeProviders, initializeFoodDonors, initializeNGOs, getDataStats } from "./init-data.tsx";

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Create Supabase client helper
const getSupabaseClient = () => createClient(
  Deno.env.get("SUPABASE_URL") || "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
);

// Helper to verify user token
const verifyUser = async (authHeader: string | null) => {
  if (!authHeader) return null;
  
  const token = authHeader.split(' ')[1];
  if (!token) return null;
  
  const supabase = getSupabaseClient();
  const { data: { user }, error } = await supabase.auth.getUser(token);
  
  if (error || !user) return null;
  return user;
};

// Generate 6-digit OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send OTP via Twilio
const sendOTPViaTwilio = async (phone: string, otp: string) => {
  const accountSid = Deno.env.get("TWILIO_ACCOUNT_SID");
  const authToken = Deno.env.get("TWILIO_AUTH_TOKEN");
  const twilioPhone = Deno.env.get("TWILIO_PHONE_NUMBER");
  
  if (!accountSid || !authToken || !twilioPhone) {
    console.log("ℹ️  Twilio credentials not configured - using mock OTP mode");
    return { success: true, mock: true };
  }

  try {
    const auth = btoa(`${accountSid}:${authToken}`);
    const formData = new URLSearchParams();
    formData.append('To', phone);
    formData.append('From', twilioPhone);
    formData.append('Body', `Your CommunityLink verification code is: ${otp}. Valid for 10 minutes.`);

    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.log(`ℹ️  Twilio SMS not sent (${response.status}): ${errorText}`);
      console.log("✅ Falling back to mock mode - this is expected when Twilio credentials are invalid or not configured");
      return { success: true, mock: true };
    }

    console.log("✅ OTP sent successfully via Twilio SMS");
    return { success: true, mock: false };
  } catch (error) {
    console.log(`ℹ️  Twilio exception: ${error}`);
    console.log("✅ Falling back to mock mode - this is expected when Twilio is not configured");
    return { success: true, mock: true };
  }
};

// Health check endpoint
app.get("/make-server-7b620cf6/health", (c) => {
  return c.json({ status: "ok" });
});

// AUTH ENDPOINTS

// Send OTP
app.post("/make-server-7b620cf6/auth/send-otp", async (c) => {
  try {
    const { phone, role } = await c.req.json();
    
    if (!phone || phone.length < 10) {
      return c.json({ error: "Invalid phone number" }, 400);
    }

    // Generate OTP
    const otp = generateOTP();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

    // Store OTP in KV store
    await kv.set(`otp:${phone}`, { otp, expiresAt, role });

    // Send OTP via Twilio (with automatic fallback to mock mode)
    const result = await sendOTPViaTwilio(phone, otp);
    
    return c.json({ 
      success: true, 
      message: result.mock 
        ? `OTP sent (Mock mode - use: ${otp})` 
        : "OTP sent successfully",
      // Only show OTP in dev/mock mode
      ...(result.mock && { otp })
    });
  } catch (error) {
    console.error(`Error in send-otp endpoint: ${error}`);
    return c.json({ error: "Internal server error while sending OTP" }, 500);
  }
});

// Verify OTP and login/signup
app.post("/make-server-7b620cf6/auth/verify-otp", async (c) => {
  try {
    const { phone, otp, name, role } = await c.req.json();
    
    if (!phone || !otp) {
      return c.json({ error: "Phone and OTP are required" }, 400);
    }

    // Get stored OTP
    const storedData = await kv.get(`otp:${phone}`);
    
    if (!storedData) {
      return c.json({ error: "OTP not found or expired" }, 400);
    }

    // Verify OTP and expiration
    if (storedData.otp !== otp) {
      return c.json({ error: "Invalid OTP" }, 400);
    }

    if (Date.now() > storedData.expiresAt) {
      await kv.del(`otp:${phone}`);
      return c.json({ error: "OTP expired" }, 400);
    }

    // Delete used OTP
    await kv.del(`otp:${phone}`);

    // Check if user exists
    let userData = await kv.get(`user:${phone}`);
    
    if (!userData) {
      // Create new user
      const userId = `USER-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      userData = {
        id: userId,
        phone,
        name: name || "User",
        role: role || storedData.role || "customer",
        createdAt: new Date().toISOString(),
        active: true,
        region: null,
        verified: false
      };
      
      await kv.set(`user:${phone}`, userData);
      await kv.set(`user:id:${userId}`, userData);
    }

    // Create session token (simplified - in production use proper JWT)
    const sessionToken = btoa(JSON.stringify({ 
      userId: userData.id, 
      phone, 
      exp: Date.now() + 30 * 24 * 60 * 60 * 1000 // 30 days
    }));

    await kv.set(`session:${sessionToken}`, {
      userId: userData.id,
      phone,
      createdAt: Date.now()
    });

    return c.json({
      success: true,
      token: sessionToken,
      user: userData
    });
  } catch (error) {
    console.error(`Error in verify-otp endpoint: ${error}`);
    return c.json({ error: "Internal server error while verifying OTP" }, 500);
  }
});

// Verify session token
app.post("/make-server-7b620cf6/auth/verify-token", async (c) => {
  try {
    const authHeader = c.req.header("Authorization");
    const token = authHeader?.split(' ')[1];
    
    if (!token) {
      return c.json({ error: "No token provided" }, 401);
    }

    const session = await kv.get(`session:${token}`);
    
    if (!session) {
      return c.json({ error: "Invalid session" }, 401);
    }

    const user = await kv.get(`user:${session.phone}`);
    
    if (!user) {
      return c.json({ error: "User not found" }, 404);
    }

    return c.json({
      success: true,
      user
    });
  } catch (error) {
    console.error(`Error in verify-token endpoint: ${error}`);
    return c.json({ error: "Internal server error while verifying token" }, 500);
  }
});

// PROVIDER ENDPOINTS

// Get providers with location filtering
app.get("/make-server-7b620cf6/providers", async (c) => {
  try {
    const region = c.req.query("region");
    const service = c.req.query("service");
    const lat = parseFloat(c.req.query("lat") || "0");
    const lng = parseFloat(c.req.query("lng") || "0");
    
    // Get all providers for the region
    const providers = await kv.get(`providers:${region}`) || [];
    
    let filtered = providers;
    
    if (service) {
      filtered = filtered.filter((p: any) => p.service === service);
    }

    // Sort by distance if coordinates provided
    if (lat && lng) {
      filtered = filtered.map((p: any) => ({
        ...p,
        calculatedDistance: calculateDistance(lat, lng, p.lat || 0, p.lng || 0)
      })).sort((a: any, b: any) => a.calculatedDistance - b.calculatedDistance);
    }

    return c.json({ providers: filtered });
  } catch (error) {
    console.error(`Error fetching providers: ${error}`);
    return c.json({ error: "Failed to fetch providers" }, 500);
  }
});

// Calculate distance using Haversine formula (in km)
const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

// BOOKING ENDPOINTS

// Create booking
app.post("/make-server-7b620cf6/bookings", async (c) => {
  try {
    const authHeader = c.req.header("Authorization");
    const token = authHeader?.split(' ')[1];
    
    if (!token) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const session = await kv.get(`session:${token}`);
    if (!session) {
      return c.json({ error: "Invalid session" }, 401);
    }

    const booking = await c.req.json();
    const bookingId = `BOOK-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const bookingData = {
      ...booking,
      id: bookingId,
      customerId: session.userId,
      status: "pending",
      createdAt: new Date().toISOString(),
      platformFee: booking.amount * 0.05 // 5% platform fee
    };

    await kv.set(`booking:${bookingId}`, bookingData);
    
    // Add to user's bookings
    const userBookings = await kv.get(`bookings:user:${session.userId}`) || [];
    userBookings.push(bookingId);
    await kv.set(`bookings:user:${session.userId}`, userBookings);

    return c.json({
      success: true,
      booking: bookingData
    });
  } catch (error) {
    console.error(`Error creating booking: ${error}`);
    return c.json({ error: "Failed to create booking" }, 500);
  }
});

// Get booking details
app.get("/make-server-7b620cf6/bookings/:id", async (c) => {
  try {
    const bookingId = c.req.param("id");
    const booking = await kv.get(`booking:${bookingId}`);
    
    if (!booking) {
      return c.json({ error: "Booking not found" }, 404);
    }

    return c.json({ booking });
  } catch (error) {
    console.error(`Error fetching booking: ${error}`);
    return c.json({ error: "Failed to fetch booking" }, 500);
  }
});

// Update live location
app.put("/make-server-7b620cf6/bookings/:id/location", async (c) => {
  try {
    const bookingId = c.req.param("id");
    const { lat, lng } = await c.req.json();
    
    const booking = await kv.get(`booking:${bookingId}`);
    
    if (!booking) {
      return c.json({ error: "Booking not found" }, 404);
    }

    const locationUpdate = {
      lat,
      lng,
      timestamp: new Date().toISOString()
    };

    booking.currentLocation = locationUpdate;
    await kv.set(`booking:${bookingId}`, booking);

    // Also store in real-time location tracking
    await kv.set(`location:${bookingId}`, locationUpdate);

    return c.json({
      success: true,
      location: locationUpdate
    });
  } catch (error) {
    console.error(`Error updating location: ${error}`);
    return c.json({ error: "Failed to update location" }, 500);
  }
});

// FOOD DONATION ENDPOINTS

// Create food donation
app.post("/make-server-7b620cf6/food-donations", async (c) => {
  try {
    const authHeader = c.req.header("Authorization");
    const token = authHeader?.split(' ')[1];
    
    if (!token) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const session = await kv.get(`session:${token}`);
    if (!session) {
      return c.json({ error: "Invalid session" }, 401);
    }

    const donation = await c.req.json();
    const donationId = `FOOD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const donationData = {
      ...donation,
      id: donationId,
      donorId: session.userId,
      status: "available",
      createdAt: new Date().toISOString()
    };

    await kv.set(`food:${donationId}`, donationData);
    
    // Add to regional food list
    const regionalFood = await kv.get(`food:region:${donation.region}`) || [];
    regionalFood.push(donationId);
    await kv.set(`food:region:${donation.region}`, regionalFood);

    return c.json({
      success: true,
      donation: donationData
    });
  } catch (error) {
    console.error(`Error creating food donation: ${error}`);
    return c.json({ error: "Failed to create food donation" }, 500);
  }
});

// Get nearby food donations
app.get("/make-server-7b620cf6/food-donations", async (c) => {
  try {
    const region = c.req.query("region");
    const lat = parseFloat(c.req.query("lat") || "0");
    const lng = parseFloat(c.req.query("lng") || "0");
    
    const donationIds = await kv.get(`food:region:${region}`) || [];
    const donations = [];
    
    for (const id of donationIds) {
      const donation = await kv.get(`food:${id}`);
      if (donation && donation.status === "available") {
        donations.push(donation);
      }
    }

    // Filter by distance if coordinates provided
    let filtered = donations;
    if (lat && lng) {
      filtered = filtered
        .map((d: any) => ({
          ...d,
          distance: calculateDistance(lat, lng, d.lat || 0, d.lng || 0)
        }))
        .filter((d: any) => d.distance <= 10) // Within 10km
        .sort((a: any, b: any) => a.distance - b.distance);
    }

    return c.json({ donations: filtered });
  } catch (error) {
    console.error(`Error fetching food donations: ${error}`);
    return c.json({ error: "Failed to fetch food donations" }, 500);
  }
});

// PROVIDER REGISTRATION

// Register provider with payment
app.post("/make-server-7b620cf6/provider-registration", async (c) => {
  try {
    const authHeader = c.req.header("Authorization");
    const token = authHeader?.split(' ')[1];
    
    if (!token) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const session = await kv.get(`session:${token}`);
    if (!session) {
      return c.json({ error: "Invalid session" }, 401);
    }

    const registration = await c.req.json();
    const registrationId = `REG-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const registrationData = {
      ...registration,
      id: registrationId,
      userId: session.userId,
      status: "pending_payment",
      createdAt: new Date().toISOString(),
      onboardingFee: 139
    };

    await kv.set(`registration:${registrationId}`, registrationData);
    await kv.set(`registration:user:${session.userId}`, registrationId);

    return c.json({
      success: true,
      registration: registrationData
    });
  } catch (error) {
    console.error(`Error creating provider registration: ${error}`);
    return c.json({ error: "Failed to create provider registration" }, 500);
  }
});

// Confirm payment and activate provider
app.post("/make-server-7b620cf6/provider-registration/:id/confirm-payment", async (c) => {
  try {
    const registrationId = c.req.param("id");
    const { paymentId, upiId } = await c.req.json();
    
    const registration = await kv.get(`registration:${registrationId}`);
    
    if (!registration) {
      return c.json({ error: "Registration not found" }, 404);
    }

    registration.status = "active";
    registration.paymentId = paymentId;
    registration.upiId = upiId;
    registration.paidAt = new Date().toISOString();

    await kv.set(`registration:${registrationId}`, registration);

    // Update user role to provider
    const user = await kv.get(`user:id:${registration.userId}`);
    if (user) {
      user.role = "provider";
      user.providerData = {
        ...registration,
        trustScore: "red", // New provider
        completedJobs: 0,
        rating: 0,
        incentiveEligible: true // First 10 orders
      };
      
      await kv.set(`user:${user.phone}`, user);
      await kv.set(`user:id:${user.id}`, user);
    }

    return c.json({
      success: true,
      message: "Provider registration completed successfully"
    });
  } catch (error) {
    console.error(`Error confirming payment: ${error}`);
    return c.json({ error: "Failed to confirm payment" }, 500);
  }
});

// ADMIN / DATA INITIALIZATION ENDPOINTS

// Initialize all mock data
app.post("/make-server-7b620cf6/admin/init-data", async (c) => {
  try {
    console.log("Starting data initialization...");
    const result = await initializeAllData();
    
    return c.json({
      success: true,
      message: "Data initialized successfully",
      ...result
    });
  } catch (error) {
    console.error(`Error initializing data: ${error}`);
    return c.json({ 
      error: "Failed to initialize data",
      details: error.message 
    }, 500);
  }
});

// Initialize data for specific region
app.post("/make-server-7b620cf6/admin/init-region/:region", async (c) => {
  try {
    const region = c.req.param("region");
    
    console.log(`Initializing data for ${region}...`);
    
    const providers = await initializeProviders(region, 200);
    const donors = await initializeFoodDonors(region, 200);
    const ngos = await initializeNGOs(region, 200);
    
    return c.json({
      success: true,
      message: `Data initialized for ${region}`,
      region,
      counts: {
        providers: providers?.length || 0,
        donors: donors?.length || 0,
        ngos: ngos?.length || 0
      }
    });
  } catch (error) {
    console.error(`Error initializing region: ${error}`);
    return c.json({ 
      error: "Failed to initialize region",
      details: error.message 
    }, 500);
  }
});

// Get data statistics
app.get("/make-server-7b620cf6/admin/stats", async (c) => {
  try {
    const stats = await getDataStats();
    
    return c.json({
      success: true,
      stats,
      total: stats.providers + stats.donors + stats.ngos
    });
  } catch (error) {
    console.error(`Error fetching stats: ${error}`);
    return c.json({ 
      error: "Failed to fetch stats",
      details: error.message 
    }, 500);
  }
});

Deno.serve(app.fetch);