import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router";
import {
  User,
  LogOut,
  Heart,
  MapPin,
  Clock,
  Package,
  Navigation,
  Filter,
  Utensils,
  Building2,
  ArrowLeft,
  Phone,
  CheckCircle2,
  Zap,
  CalendarClock
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import LiveLocationTracker from "../components/LiveLocationTracker";
import { tamilNaduRegions } from "../data/mockData";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { getUserData } from "../utils/api";
import { fetchFoodDonationsByRegion, mapDonationToFrontend, updateFoodDonationStatus } from "../services/api";
import BloodDonationForm from "../components/BloodDonationForm";
import Logo from "../components/Logo";
import BloodDonationAlerts from "../components/BloodDonationAlerts";
import FoodPickupAlerts from "../components/FoodPickupAlerts";
import SOSButton from "../components/SOSButton";
import SOSAlerts from "../components/SOSAlerts";

export default function NGODashboard() {
  const [selectedRegion, setSelectedRegion] = useState("Chennai");
  const [foodDonations, setFoodDonations] = useState<any[]>([]);
  const [confirmedPickups, setConfirmedPickups] = useState<string[]>([]);
  const [activeTracking, setActiveTracking] = useState<any | null>(null);
  const [ngoPosition, setNgoPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [donationFilter, setDonationFilter] = useState<'all' | 'quick' | 'scheduled'>('all');

  useEffect(() => {
    let subscription: any = null;

    const loadDonations = async () => {
      const dbDonations = await fetchFoodDonationsByRegion(selectedRegion);
      const mappedDonations = dbDonations.map(mapDonationToFrontend);
      setFoodDonations(mappedDonations.filter((d: any) => d.status === "available"));
    };

    loadDonations();

    subscription = supabase
      .channel(`public:food_donations:region=${selectedRegion}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'food_donations', filter: `region=eq.${selectedRegion}` }, () => {
        loadDonations();
      })
      .subscribe();

    return () => {
      if (subscription) supabase.removeChannel(subscription);
    };
  }, [selectedRegion]);

  // Watch NGO's GPS position for live tracking
  useEffect(() => {
    if (!activeTracking) return;
    let watchId: number;
    if (navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => setNgoPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => setNgoPosition({ lat: 13.0827 + (Math.random() - 0.5) * 0.02, lng: 80.2707 + (Math.random() - 0.5) * 0.02 }),
        { enableHighAccuracy: true }
      );
    }
    return () => { if (watchId) navigator.geolocation.clearWatch(watchId); };
  }, [activeTracking]);

  const handleConfirmPickup = async (donationId: string) => {
    try {
      await updateFoodDonationStatus(donationId, 'picked', 'Akshaya Patra');
      setConfirmedPickups(prev => [...prev, donationId]);
      toast.success("Pickup confirmed! Opening tracking...");
      // Auto-open the tracking view
      const donation = foodDonations.find((d: any) => d.id === donationId);
      if (donation) setActiveTracking(donation);
    } catch {
      toast.error("Failed to confirm pickup.");
    }
  };

  const handleAlertAccepted = (donation: any) => {
    setConfirmedPickups(prev => [...prev, donation.id]);
    setActiveTracking(donation);
  };

  const isPickupConfirmed = (donationId: string) => {
    return confirmedPickups.includes(donationId);
  };

  const ngoData = getUserData();
  const ngoId = ngoData?.id || ngoData?.mobile_number || "";

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white pb-20">
      <BloodDonationAlerts region={selectedRegion} />
      <SOSAlerts region={selectedRegion} currentUserId={ngoId} />
      <FoodPickupAlerts region={selectedRegion} ngoName="Akshaya Patra" onPickupAccepted={handleAlertAccepted} />

      {/* Full-screen tracking overlay */}
      {activeTracking && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col">
          <div className="bg-gradient-to-r from-green-600 to-emerald-600 text-white p-4 flex items-center gap-4">
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/20" onClick={() => setActiveTracking(null)}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex-1">
              <h2 className="font-bold text-lg">Navigating to Pickup</h2>
              <p className="text-sm text-green-100">{activeTracking.donor_name || activeTracking.donorName} — {activeTracking.food_type || activeTracking.foodType}</p>
            </div>
            <Badge className="bg-white/20 text-white">LIVE</Badge>
          </div>

          <div className="flex-1 bg-green-50 flex items-center justify-center relative">
            {/* Simulated Map */}
            <div className="w-full h-full bg-gradient-to-br from-green-100 to-emerald-50 flex flex-col items-center justify-center gap-6 p-8">
              <div className="bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                    <Navigation className="h-6 w-6 text-green-600 animate-pulse" />
                  </div>
                  <div>
                    <p className="font-bold text-green-700">En Route to Donor</p>
                    <p className="text-sm text-gray-500">
                      {ngoPosition ? `${ngoPosition.lat.toFixed(4)}, ${ngoPosition.lng.toFixed(4)}` : 'Acquiring GPS...'}
                    </p>
                  </div>
                </div>

                <div className="border-t pt-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Utensils className="h-4 w-4 text-gray-400" />
                    <span className="font-medium">{activeTracking.food_type || activeTracking.foodType}</span>
                    <span className="text-gray-500">— {activeTracking.quantity}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="h-4 w-4 text-gray-400" />
                    <span>{activeTracking.location || activeTracking.region}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-gray-400" />
                    <span>{new Date(activeTracking.pickup_time || activeTracking.pickupTime).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 w-full max-w-sm">
                <Button className="flex-1 bg-green-600 hover:bg-green-700 text-white" onClick={() => {
                  toast.success('Food collected! Delivering to orphanage...');
                  setActiveTracking(null);
                }}>
                  <CheckCircle2 className="h-4 w-4 mr-2" /> Mark Collected
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Logo />
            <div className="flex items-center gap-4">
              <SOSButton 
                userId={ngoId} 
                userName={ngoData?.name || "NGO"} 
                userRole="ngo" 
                region={selectedRegion} 
              />
              <BloodDonationForm region={selectedRegion} requester_id={ngoId} requester_role="ngo" />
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Welcome, Akshaya Patra!</h1>
          <p className="text-gray-600">Find nearby food donations to serve the community</p>
        </div>

        {/* Impact Stats */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="p-6 bg-gradient-to-br from-orange-50 to-red-50">
            <Heart className="h-8 w-8 text-orange-600 mb-2" />
            <div className="text-2xl font-bold text-orange-600">342</div>
            <div className="text-sm text-gray-600">Total Pickups</div>
          </Card>
          <Card className="p-6 bg-gradient-to-br from-green-50 to-emerald-50">
            <Utensils className="h-8 w-8 text-green-600 mb-2" />
            <div className="text-2xl font-bold text-green-600">8,450</div>
            <div className="text-sm text-gray-600">Meals Collected</div>
          </Card>
          <Card className="p-6 bg-gradient-to-br from-orange-50 to-cyan-50">
            <User className="h-8 w-8 text-orange-500 mb-2" />
            <div className="text-2xl font-bold text-orange-500">15,300</div>
            <div className="text-sm text-gray-600">People Served</div>
          </Card>
        </div>

        {/* Live Location Tracker */}
        {confirmedPickups.length > 0 && (
          <div className="mb-8">
            <LiveLocationTracker userName="Akshaya Patra" userRole="ngo" />
          </div>
        )}

        {/* Filters */}
        <Card className="p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium mb-2">Search Location</label>
              <Select value={selectedRegion} onValueChange={setSelectedRegion}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {tamilNaduRegions.map(region => (
                    <SelectItem key={region} value={region}>{region}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="text-sm text-gray-600">
              Found {foodDonations.length} available donations
            </div>
          </div>
        </Card>

        {/* Quick / Scheduled Filter */}
        <div className="flex gap-3 mb-6">
          <Button
            variant={donationFilter === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setDonationFilter('all')}
          >
            All
          </Button>
          <Button
            variant={donationFilter === 'quick' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setDonationFilter('quick')}
            className={donationFilter === 'quick' ? 'bg-orange-500 hover:bg-orange-600' : ''}
          >
            <Zap className="h-4 w-4 mr-1" /> Quick
          </Button>
          <Button
            variant={donationFilter === 'scheduled' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setDonationFilter('scheduled')}
            className={donationFilter === 'scheduled' ? 'bg-green-600 hover:bg-green-700' : ''}
          >
            <CalendarClock className="h-4 w-4 mr-1" /> Scheduled
          </Button>
        </div>

        {/* Food Donation Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {foodDonations
            .filter(d => donationFilter === 'all' || (d.donationType || 'quick') === donationFilter)
            .map((donation) => {
              const pickupTime = new Date(donation.pickupTime);
              const isConfirmed = isPickupConfirmed(donation.id);

              return (
                <Card key={donation.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="p-6">
                    {/* Donor Header */}
                    <div className="flex items-start gap-3 mb-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-full flex items-center justify-center flex-shrink-0">
                        <Building2 className="h-6 w-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg">{donation.donorName}</h3>
                        <Badge className="bg-green-100 text-green-700 mt-1">
                          Available
                        </Badge>
                        {(donation.donationType || 'quick') === 'quick' ? (
                          <Badge className="bg-orange-100 text-orange-700 ml-1 mt-1">
                            <Zap className="h-3 w-3 mr-1" /> Quick
                          </Badge>
                        ) : (
                          <Badge className="bg-emerald-100 text-emerald-700 ml-1 mt-1">
                            <CalendarClock className="h-3 w-3 mr-1" /> Scheduled
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Food Details */}
                    <div className="space-y-3 mb-4">
                      <div className="flex items-center gap-2">
                        <Utensils className="h-4 w-4 text-gray-600" />
                        <span className="font-medium">{donation.foodType}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Package className="h-4 w-4" />
                        <span>{donation.quantity}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Clock className="h-4 w-4" />
                        <span>
                          {pickupTime.toLocaleDateString()} at {pickupTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <MapPin className="h-4 w-4" />
                        <span>{donation.location}</span>
                        <Badge variant="secondary" className="ml-auto">
                          {donation.distance} km away
                        </Badge>
                      </div>
                    </div>

                    {/* Posted Time */}
                    <div className="text-xs text-gray-500 mb-4">
                      Posted {new Date(donation.postedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>

                    {/* Action Button */}
                    {!isConfirmed ? (
                      <Button
                        onClick={() => handleConfirmPickup(donation.id)}
                        className="w-full bg-green-600 hover:bg-green-700"
                      >
                        <Navigation className="mr-2 h-4 w-4" />
                        Confirm Pickup
                      </Button>
                    ) : (
                      <div className="space-y-2">
                        <Badge className="w-full justify-center py-2 bg-orange-500">
                          Pickup Confirmed
                        </Badge>
                        <Button
                          size="sm"
                          className="w-full bg-emerald-600 hover:bg-emerald-700 mt-1"
                          onClick={() => setActiveTracking(donation)}
                        >
                          <Navigation className="mr-2 h-4 w-4" />
                          Track on Map
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
        </div>

        {foodDonations.length === 0 && (
          <Card className="p-12 text-center">
            <Filter className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No Food Donations Available</h3>
            <p className="text-gray-600 mb-4">
              Check back later or try a different location
            </p>
            <Button
              variant="outline"
              onClick={() => setSelectedRegion("Chennai")}
            >
              Reset Location
            </Button>
          </Card>
        )}
      </div>
    </div>
  );
}
