import { useState, useEffect } from "react";
import { Link } from "react-router";
import { 
  MapPin, 
  Star, 
  BadgeCheck, 
  Clock, 
  Navigation,
  Search,
  Filter,
  LogOut,
  User
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import { Card } from "../components/ui/card";
import BookingModal from "../components/BookingModal";
import SwiggyTrackingView from "../components/SwiggyTrackingView";
import FlipkartTrackingView from "../components/FlipkartTrackingView";
import { serviceTypes, tamilNaduRegions } from "../data/mockData";
import { getCurrentLocation, detectRegion } from "../utils/location";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { fetchProvidersByRegion, mapProviderToFrontend } from "../services/api";

export default function CustomerDashboard() {
  const [selectedService, setSelectedService] = useState<string>("");
  const [selectedRegion, setSelectedRegion] = useState<string>("Chennai");
  const [searchTerm, setSearchTerm] = useState("");
  const [providers, setProviders] = useState<any[]>([]);
  const [filteredProviders, setFilteredProviders] = useState<any[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<any>(null);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [activeBooking, setActiveBooking] = useState<{id?: string; booking_type?: string; provider: any; details: any} | null>(null);

  useEffect(() => {
    let subscription: any = null;

    const loadProviders = async () => {
      const dbProviders = await fetchProvidersByRegion(selectedRegion);
      const mappedProviders = dbProviders.map(mapProviderToFrontend);
      setProviders(mappedProviders);
      setFilteredProviders(mappedProviders);
    };

    loadProviders();

    // Subscribe to realtime updates for this region's providers
    subscription = supabase
      .channel(`public:providers:region=${selectedRegion}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'providers', filter: `region=eq.${selectedRegion}` }, () => {
        console.log('Realtime update received for providers.');
        loadProviders(); // Refresh the list from the database
      })
      .subscribe();

    return () => {
      if (subscription) supabase.removeChannel(subscription);
    };
  }, [selectedRegion]);

  // Listen for realtime updates on active booking
  useEffect(() => {
    if (!activeBooking?.id) return;
    
    // Create distinct channel string for bookings vs providers
    const channelName = `public:bookings:id=${activeBooking.id}`;
    
    const bookingSub = supabase
      .channel(channelName)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'app_bookings', filter: `id=eq.${activeBooking.id}` }, (payload) => {
        console.log('Realtime update received for booking.', payload);
        setActiveBooking(prev => {
          if (!prev) return null;
          return {
            ...prev,
            ...payload.new, // Merge updated db status/details into existing UI object
            details: prev.details, // keep the details prop
            provider: prev.provider // keep the provider prop
          };
        });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(bookingSub);
    };
  }, [activeBooking?.id]);

  useEffect(() => {
    let filtered = providers;

    if (selectedService) {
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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
                <User className="h-6 w-6 text-white" />
              </div>
              <span className="text-xl font-bold">CommunityLink</span>
            </Link>
            <div className="flex items-center gap-4">
              <Link to="/dashboard">
                <Button variant="outline" size="sm">
                  <User className="mr-2 h-4 w-4" />
                  My Profile
                </Button>
              </Link>
              <Link to="/">
                <Button variant="ghost" size="sm">
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {activeBooking ? (
        activeBooking.booking_type === 'scheduled' || activeBooking.details?.bookingType === 'scheduled' ? (
          <FlipkartTrackingView 
            booking={activeBooking} 
            onClose={() => setActiveBooking(null)} 
          />
        ) : (
          <SwiggyTrackingView 
            booking={activeBooking} 
            onClose={() => setActiveBooking(null)} 
          />
        )
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Welcome Section */}
          <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Find Local Services</h1>
          <p className="text-gray-600">Book trusted service providers near you</p>
        </div>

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
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                  >
                    Book Now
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
      )}

      {/* Booking Modal */}
      <BookingModal
        open={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        provider={selectedProvider}
        onConfirm={(provider, details) => {
          setActiveBooking({ ...details, provider });
        }}
      />
    </div>
  );
}
