import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router";
import { 
  MapPin, 
  Star, 
  BadgeCheck, 
  Clock, 
  Navigation,
  Search,
  Filter,
  LogOut,
  User,
  CheckCircle2,
  XCircle,
  Loader2,
  Car,
  ArrowLeft
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import BookingModal from "../components/BookingModal";
import { serviceTypes, tamilNaduRegions } from "../data/mockData";
import { fetchProvidersByRegion, mapProviderToFrontend, getCustomerActiveBooking, fetchNearbyOnlineProviders } from "../services/api";
import { getCurrentLocation, detectRegion } from "../utils/location";
import { toast } from "sonner";
import SwiggyTrackingView from "../components/SwiggyTrackingView";
import FlipkartTrackingView from "../components/FlipkartTrackingView";
import { supabase } from "../../lib/supabase";
import { getUserData } from "../utils/api";
import BloodDonationForm from "../components/BloodDonationForm";
import BloodDonationAlerts from "../components/BloodDonationAlerts";
import Logo from "../components/Logo";
import RatingModal from "../components/RatingModal";
import SOSButton from "../components/SOSButton";
import SOSAlerts from "../components/SOSAlerts";
import { LanguageSwitcher } from "../components/LanguageSwitcher";

export default function CustomerDashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [selectedService, setSelectedService] = useState<string>("");
  const [selectedRegion, setSelectedRegion] = useState<string>("Chennai");
  const [searchTerm, setSearchTerm] = useState("");
  const [providers, setProviders] = useState<any[]>([]);
  const [filteredProviders, setFilteredProviders] = useState<any[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<any>(null);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);

  // Online Providers State
  const [onlineProviders, setOnlineProviders] = useState<any[]>([]);
  const [isLoadingOnlineProviders, setIsLoadingOnlineProviders] = useState(false);

  // --- REAL-TIME BOOKING STATE ---
  const [activeBooking, setActiveBooking] = useState<any>(null);
  const [bookingStatus, setBookingStatus] = useState<'none' | 'pending' | 'accepted' | 'rejected' | 'completed'>('none');
  const [showTracking, setShowTracking] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const realtimeChannelRef = useRef<any>(null);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const customerIdRef = useRef<string>('');

  // On mount: load providers + check for existing active booking + set up real-time
  useEffect(() => {
    const loadProviders = async () => {
      try {
        const data = await fetchProvidersByRegion(selectedRegion);
        const mapped = (data || []).map(mapProviderToFrontend);
        setProviders(mapped);
        setFilteredProviders(mapped);
      } catch (error) {
        console.error('Failed to fetch providers:', error);
        toast.error('Failed to load providers. Please try again.');
      }
    };
    loadProviders();
  }, [selectedRegion]);

  // ----- Helper: handle a booking status change (shared by realtime + polling) -----
  const handleBookingStatusChange = (newBooking: any) => {
    const status = newBooking.status;
    console.log('[CustomerDashboard] Booking status changed →', status, newBooking);

    setActiveBooking(newBooking);

    if (status === 'accepted') {
      setBookingStatus('accepted');
      setShowTracking(true);
      toast.success('✅ Provider accepted! Redirecting to live tracking...', { duration: 4000 });
    } else if (status === 'cancelled') {
      setBookingStatus('rejected');
      setShowTracking(false);
      toast.error('❌ Provider rejected your request. Please try another provider.', { duration: 5000 });
    } else if (status === 'arriving' || status === 'in_progress') {
      setBookingStatus('accepted');
      setShowTracking(true);
    } else if (status === 'completed') {
      setBookingStatus('completed');
      setShowTracking(false);
      setShowRatingModal(true);
      toast.success('🎉 Service completed! How was your experience?');
      // We don't auto-reset the booking here anymore, 
      // the RatingModal will handle closing via callback
    }
  };

  // Check for a pre-existing active booking on mount (handles page refresh)
  useEffect(() => {
    const customer = getUserData();
    if (!customer) return;

    const customerId = customer.id || customer.mobile_number || customer.phone;
    if (!customerId) return;
    customerIdRef.current = customerId;

    const checkActiveBooking = async () => {
      try {
        const booking = await getCustomerActiveBooking(customerId);
        if (booking) {
          setActiveBooking(booking);
          const status = booking.status;
          if (status === 'pending') {
            setBookingStatus('pending');
          } else if (status === 'accepted' || status === 'arriving' || status === 'in_progress') {
            setBookingStatus('accepted');
            if (status === 'arriving' || status === 'in_progress') {
              setShowTracking(true);
            }
          }
        }
      } catch (e) {
        console.error('Could not check active booking on mount:', e);
      }
    };

    checkActiveBooking();
    setupRealtimeSubscription(customerId);

    return () => {
      if (realtimeChannelRef.current) {
        supabase.removeChannel(realtimeChannelRef.current);
      }
    };
  }, []);

  // Fetch online providers when component mounts or location changes
  useEffect(() => {
    const fetchOnline = async () => {
      setIsLoadingOnlineProviders(true);
      try {
        // Use detected region coords or default Chennai coords
        const lat = 13.0827; 
        const lng = 80.2707;
        const providers = await fetchNearbyOnlineProviders(lat, lng, 50); // 50km radius
        setOnlineProviders(providers);
      } catch (err) {
        console.error("Failed to fetch online providers:", err);
      } finally {
        setIsLoadingOnlineProviders(false);
      }
    };
    fetchOnline();
  }, []);

  // ----- POLLING FALLBACK: poll every 3s while a booking is pending or accepted -----
  useEffect(() => {
    // Start polling when we have an active/pending booking
    if (bookingStatus === 'pending' || bookingStatus === 'accepted') {
      if (pollingRef.current) clearInterval(pollingRef.current);

      pollingRef.current = setInterval(async () => {
        const cId = customerIdRef.current;
        if (!cId) return;
        try {
          const booking = await getCustomerActiveBooking(cId);
          if (!booking) return;
          // Only react if the status actually changed from what we know
          if (booking.status !== bookingStatus && !(bookingStatus === 'accepted' && (booking.status === 'arriving' || booking.status === 'in_progress'))) {
            console.log('[Polling] Detected status change →', booking.status);
            handleBookingStatusChange(booking);
          }
          // Also update activeBooking data even if status label didn't change (e.g., provider_location updated)
          setActiveBooking(booking);
        } catch (err) {
          // Silently ignore polling errors
        }
      }, 3000);
    } else {
      // No active booking — stop polling
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    }

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, [bookingStatus]);

  const setupRealtimeSubscription = (customerId: string) => {
    // Subscribe WITHOUT a column filter — Supabase Realtime filters can silently
    // fail with certain ID formats (e.g. mock IDs with special characters).
    // We do client-side filtering instead for reliability.
    const channel = supabase
      .channel(`customer_bookings_${Date.now()}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'app_bookings',
      }, (payload) => {
        const newBooking = payload.new as any;
        console.log('[Realtime] app_bookings UPDATE received:', newBooking.id, 'status:', newBooking.status, 'customer_id:', newBooking.customer_id);

        // Client-side filter: only react to bookings belonging to THIS customer
        if (newBooking.customer_id !== customerId) return;

        handleBookingStatusChange(newBooking);
      })
      .subscribe((status: string) => {
        console.log('[Realtime] Subscription status:', status);
      });

    realtimeChannelRef.current = channel;
  };

  // Listen for new booking being created by BookingModal
  useEffect(() => {
    const handleBookingCreated = (e: any) => {
      const booking = e.detail;
      setActiveBooking(booking);
      setBookingStatus('pending');
    };
    window.addEventListener('booking_created', handleBookingCreated);
    return () => window.removeEventListener('booking_created', handleBookingCreated);
  }, []);

  useEffect(() => {
    let filtered = providers;

    if (selectedService && selectedService !== 'all') {
      filtered = filtered.filter(p => p.service === selectedService);
    }

    if (searchTerm) {
      filtered = filtered.filter(p => 
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.service.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredProviders(filtered);
  }, [selectedService, searchTerm, providers]);

  const detectMyLocation = async () => {
    setDetectingLocation(true);
    try {
      const location = await getCurrentLocation();
      const region = detectRegion(location.latitude, location.longitude);
      setSelectedRegion(region);
      toast.success(`Location detected: ${region}`);
    } catch (error: any) {
      toast.error("Unable to detect location. Please select manually.");
    } finally {
      setDetectingLocation(false);
    }
  };

  const getTrustScoreColor = (score: string) => {
    switch (score) {
      case "green": return "bg-green-500";
      case "yellow": return "bg-yellow-500";
      case "red": return "bg-red-500";
      default: return "bg-gray-500";
    }
  };

  const getTrustScoreLabel = (score: string) => {
    switch (score) {
      case "green": return "Highly Trusted";
      case "yellow": return "Moderately Trusted";
      case "red": return "New Provider";
      default: return "Unknown";
    }
  };

  const handleBookNow = (provider: any) => {
    setSelectedProvider(provider);
    setBookingModalOpen(true);
  };

  const handleHideTracking = () => {
    setShowTracking(false);
    // We do NOT clear activeBooking or status here, 
    // so the user can still see the banner and toggle back to map.
  };

  // ----------------------------------------------------------------
  // Show the full-screen tracking view 
  // ----------------------------------------------------------------
  if (showTracking && activeBooking) {
    const isScheduled = activeBooking.booking_type === 'scheduled';
    const isArriving = activeBooking.status === 'arriving';
    const isInProgress = activeBooking.status === 'in_progress';

    // ----------------------------------------------------------------
    // Logic for choosing which view to show:
    // 1. If status is 'arriving' (on the way) -> ALWAYS show Map (Swiggy)
    // 2. If status is 'in_progress' (work started) -> ALWAYS show Timeline (Flipkart)
    // 3. If status is 'accepted' & it's scheduled -> Show Timeline (Flipkart)
    // ----------------------------------------------------------------

    if (isArriving) {
       // Swiggy Map View (continues below)
    } else if (isInProgress || (isScheduled && activeBooking.status === 'accepted')) {
      return <FlipkartTrackingView booking={activeBooking} onClose={handleHideTracking} />;
    }

    // For quick bookings, or when a scheduled booking is 'arriving'
    const trackingBooking = {
      id: activeBooking.id,
      otp: activeBooking.otp,
      status: activeBooking.status,
      provider: {
        name: activeBooking.provider_name,
        service: activeBooking.service,
        phone: activeBooking.provider_phone || '+919876543210',
        imageUrl: activeBooking.work_start_photo_url || activeBooking.live_photo_url || `https://i.pravatar.cc/150?u=${activeBooking.provider_id}`,
        rating: '4.9'
      },
      details: {
        address: activeBooking.address,
        totalPrice: activeBooking.total_price,
        userLocation: {
          lat: activeBooking.customer_location_lat || 13.0827,
          lng: activeBooking.customer_location_lng || 80.2707,
        },
        providerLocation: {
          lat: activeBooking.provider_location_lat || 13.0454,
          lng: activeBooking.provider_location_lng || 80.2378,
        }
      }
    };

    return <SwiggyTrackingView booking={trackingBooking} onClose={handleHideTracking} />;
  }

  // ----------------------------------------------------------------
  // Status Banner Component (inline)
  // ----------------------------------------------------------------
  const BookingStatusBanner = () => {
    if (bookingStatus === 'none') return null;

    if (bookingStatus === 'pending') {
      return (
        <Card className="mb-6 border-2 border-orange-400 bg-gradient-to-r from-orange-50 to-amber-50 overflow-hidden">
          <div className="p-5 flex items-center gap-4">
            <div className="relative shrink-0">
              <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center">
                <Loader2 className="h-6 w-6 text-orange-500 animate-spin" />
              </div>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-bold text-orange-700 text-lg">Waiting for Provider</span>
                <Badge className="bg-orange-500 animate-pulse text-white text-xs">PENDING</Badge>
              </div>
              <p className="text-sm text-gray-600">
                Your booking for <strong>{activeBooking?.service}</strong> has been sent to <strong>{activeBooking?.provider_name}</strong>. Waiting for confirmation…
              </p>
            </div>
          </div>
        </Card>
      );
    }

    if (bookingStatus === 'accepted') {
      return (
        <Card className="mb-6 border-2 border-green-400 bg-gradient-to-r from-green-50 to-emerald-50 overflow-hidden">
          <div className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-6 w-6 text-green-600" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-bold text-green-700 text-lg">Provider is Coming! 🚗</span>
                <Badge className="bg-green-600 text-white text-xs">ACCEPTED</Badge>
              </div>
              <p className="text-sm text-gray-600">
                <strong>{activeBooking?.provider_name}</strong> accepted your request and is heading your way.
              </p>
              {activeBooking?.otp && (
                <p className="text-xs text-gray-500 mt-1">
                  Share OTP with provider when they arrive: <strong className="font-mono text-lg tracking-widest text-orange-600">{activeBooking.otp}</strong>
                </p>
              )}
            </div>
            <Button
              className="shrink-0 bg-green-600 hover:bg-green-700 gap-2"
              onClick={() => setShowTracking(true)}
            >
              <Car className="h-4 w-4" />
              Track Provider
            </Button>
          </div>
        </Card>
      );
    }

    if (bookingStatus === 'rejected') {
      return (
        <Card className="mb-6 border-2 border-red-300 bg-gradient-to-r from-red-50 to-rose-50 overflow-hidden">
          <div className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center shrink-0">
              <XCircle className="h-6 w-6 text-red-500" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-bold text-red-700 text-lg">Request Rejected</span>
                <Badge variant="destructive" className="text-xs">REJECTED</Badge>
              </div>
              <p className="text-sm text-gray-600">
                <strong>{activeBooking?.provider_name}</strong> is unavailable right now. Please try another provider.
              </p>
            </div>
            <Button
              variant="outline"
              className="shrink-0 border-red-300 text-red-600 hover:bg-red-50"
              onClick={() => { setBookingStatus('none'); setActiveBooking(null); }}
            >
              Try Another
            </Button>
          </div>
        </Card>
      );
    }

    if (bookingStatus === 'completed') {
      return (
        <Card className="mb-6 border-2 border-blue-300 bg-gradient-to-r from-blue-50 to-indigo-50 overflow-hidden">
          <div className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
              <Star className="h-6 w-6 text-blue-600 fill-blue-200" />
            </div>
            <div className="flex-1">
              <span className="font-bold text-blue-700 text-lg">Service Completed! 🎉</span>
              <p className="text-sm text-gray-600 mt-1">Thank you for using CommunityLink. Hope you had a great experience!</p>
            </div>
          </div>
        </Card>
      );
    }

    return null;
  };

  const userData = getUserData();
  const userId = userData?.id || userData?.mobile_number || "";

  return (
    <div className="min-h-screen bg-gray-50">
      <BloodDonationAlerts region={selectedRegion} />
      <SOSAlerts region={selectedRegion} currentUserId={userId} />
      
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={() => navigate('/role-selection')} className="rounded-full">
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <Link to="/" className="flex items-center gap-2">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
                  <User className="h-6 w-6 text-white" />
                </div>
                <span className="text-xl font-bold">CommunityLink</span>
              </Link>
            </div>
            <div className="flex items-center gap-4">
              <LanguageSwitcher />
              <SOSButton 
                userId={userId} 
                userName={userData?.name || "Customer"} 
                userRole="customer" 
                region={selectedRegion} 
              />
              <BloodDonationForm region={selectedRegion} requester_id={userId} requester_role="customer" />
              <Link to="/dashboard">
                <Button variant="outline" size="sm">
                  <User className="mr-2 h-4 w-4" />
                  {t('common.myProfile')}
                </Button>
              </Link>
              <Link to="/">
                <Button variant="ghost" size="sm">
                  <LogOut className="mr-2 h-4 w-4" />
                  {t('common.logout')}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">{t('common.findLocalServices')}</h1>
          <p className="text-gray-600">{t('common.bookTrustedProviders')}</p>
        </div>

        {/* ─── LIVE BOOKING STATUS BANNER ─── */}
        <BookingStatusBanner />

        {/* ─── ACTIVE PROVIDERS NEARBY - HORIZONTAL SCROLL ─── */}
        {onlineProviders.length > 0 && bookingStatus === 'none' && (
          <section className="mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center gap-2 mb-4">
              <div className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
              </div>
              <h2 className="text-xl font-bold text-gray-900">{t('common.activeProviders')}</h2>
            </div>
            
            <div className="flex overflow-x-auto gap-4 pb-4 snap-x hide-scrollbar">
              {onlineProviders.map(provider => (
                <Card 
                  key={provider.id} 
                  className="min-w-[280px] w-[280px] shrink-0 snap-start overflow-hidden border border-green-100 shadow-sm hover:shadow-md transition-shadow relative cursor-pointer group"
                  onClick={() => {
                    setSelectedProvider(provider);
                    setBookingModalOpen(true);
                  }}
                >
                  {/* Availability Badge */}
                  <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-full text-xs font-bold text-green-700 border border-green-100 flex items-center shadow-sm z-10 transition-transform group-hover:scale-105">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5 animate-pulse"></span>
                    {t('common.availableNow')}
                  </div>
                  
                  {/* Banner & Avatar Profile */}
                  <div className="h-24 bg-gradient-to-r from-green-50 via-emerald-50 to-teal-50 w-full relative">
                    <div className="absolute -bottom-10 left-4">
                      <div className="relative">
                        <img 
                          src={provider.live_photo_url || provider.imageUrl || `https://i.pravatar.cc/150?u=${provider.id}`}
                          alt={provider.name}
                          className="w-20 h-20 rounded-full border-4 border-white shadow-md object-cover bg-white"
                        />
                        {provider.live_photo_url && (
                          <div className="absolute bottom-0 right-0 bg-white rounded-full p-0.5 shadow-sm">
                             <CheckCircle2 className="w-5 h-5 text-green-500 fill-green-50" />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* Provider Info */}
                  <div className="pt-12 px-5 pb-5">
                    <h3 className="font-bold text-lg text-gray-900 leading-tight">
                      {provider.name}
                    </h3>
                    <p className="text-sm text-gray-600 font-medium mb-3 mt-0.5">{provider.service}</p>
                    
                    <div className="flex flex-col gap-2">
                       <div className="flex items-center justify-between">
                         <div className="flex items-center gap-1.5 bg-orange-50 px-2 py-0.5 rounded text-orange-700 border border-orange-100/50">
                            <Star className="h-3 w-3 fill-orange-500 text-orange-500" />
                            <span className="font-bold text-xs">{provider.rating}</span>
                         </div>
                         <div className="flex items-center text-xs text-gray-500">
                            <MapPin className="h-3 w-3 mr-1 text-gray-400" />
                            {provider.distance || "Near you"}
                         </div>
                       </div>
                    </div>
                    
                     <Button className="w-full mt-4 bg-green-600 hover:bg-green-700 text-white shadow-sm gap-2 uppercase tracking-wider font-bold text-xs transition-colors group-hover:bg-green-700">
                       {t('common.bookNow')}
                     </Button>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Search & Filters */}
        <Card className="p-6 mb-8">
          <div className="grid md:grid-cols-4 gap-4">
            {/* Service Dropdown */}
            <div>
              <label className="block text-sm font-medium mb-2">Service Type</label>
              <Select value={selectedService} onValueChange={setSelectedService}>
                <SelectTrigger>
                  <SelectValue placeholder="All Services" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Services</SelectItem>
                  {serviceTypes.map(service => (
                    <SelectItem key={service} value={service}>{service}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Location */}
            <div>
              <label className="block text-sm font-medium mb-2">Location</label>
              <div className="flex gap-2">
                <Select value={selectedRegion} onValueChange={setSelectedRegion}>
                  <SelectTrigger className="flex-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {tamilNaduRegions.map(region => (
                      <SelectItem key={region} value={region}>{region}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={detectMyLocation}
                  disabled={detectingLocation}
                  title="Detect my location"
                >
                  <Navigation className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Search */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by name or service..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-gray-600">
              Found {filteredProviders.length} providers in {selectedRegion}
            </span>
            {selectedService && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSelectedService("");
                  setSearchTerm("");
                }}
              >
                Clear Filters
              </Button>
            )}
          </div>
        </Card>

        {/* Provider Cards Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProviders.map((provider) => (
            <Card key={provider.id} className="overflow-hidden hover:shadow-lg transition-shadow">
              <div className="p-6">
                {/* Provider Header */}
                <div className="flex items-start gap-4 mb-4">
                  <img
                    src={provider.imageUrl}
                    alt={provider.name}
                    className="w-16 h-16 rounded-full object-cover"
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg">{provider.name}</h3>
                    <p className="text-sm text-gray-600">{provider.service}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      <span className="text-sm font-medium">{provider.rating}</span>
                      <span className="text-xs text-gray-500">({provider.completedJobs} jobs)</span>
                    </div>
                  </div>
                </div>

                {/* Provider Details */}
                <div className="space-y-2 mb-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Experience</span>
                    <span className="font-medium">{provider.experience} years</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      Distance
                    </span>
                    <span className="font-medium">{provider.distance} km away</span>
                  </div>
                </div>

                {/* Badges */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {provider.available ? (
                    <Badge className="bg-green-100 text-green-700 hover:bg-green-100">
                      <Clock className="h-3 w-3 mr-1" />
                      Available Now
                    </Badge>
                  ) : (
                    <Badge variant="secondary">
                      Busy
                    </Badge>
                  )}
                  <Badge className={`${getTrustScoreColor(provider.trustScore)} text-white`}>
                    <BadgeCheck className="h-3 w-3 mr-1" />
                    {getTrustScoreLabel(provider.trustScore)}
                  </Badge>
                </div>

                {/* Price & CTA */}
                <div className="flex items-center justify-between pt-4 border-t">
                  <div>
                    <div className="text-xs text-gray-600">Starting from</div>
                    <div className="text-2xl font-bold text-blue-600">₹{provider.price}</div>
                  </div>
                  <Button
                    onClick={() => handleBookNow(provider)}
                    disabled={bookingStatus === 'pending' || bookingStatus === 'accepted'}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60"
                  >
                    {bookingStatus === 'pending' ? 'Request Pending…' : 
                     bookingStatus === 'accepted' ? 'Provider Coming' : 
                     'Book Now'}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {filteredProviders.length === 0 && (
          <Card className="p-12 text-center">
            <Filter className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No providers found</h3>
            <p className="text-gray-600 mb-4">
              Try adjusting your filters or search in a different location
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setSelectedService("");
                setSearchTerm("");
              }}
            >
              Clear Filters
            </Button>
          </Card>
        )}
      </div>

      {/* Booking Modal */}
      <BookingModal
        open={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        provider={selectedProvider}
      />
      <RatingModal 
        isOpen={showRatingModal} 
        onClose={() => {
          setShowRatingModal(false);
          setActiveBooking(null);
          setBookingStatus('none');
        }} 
        booking={activeBooking} 
      />
    </div>
  );
}
