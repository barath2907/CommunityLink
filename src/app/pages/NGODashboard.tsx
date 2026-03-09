import { useState, useEffect } from "react";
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
  Building2
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import LiveLocationTracker from "../components/LiveLocationTracker";
import { tamilNaduRegions } from "../data/mockData";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { fetchFoodDonationsByRegion, mapDonationToFrontend } from "../services/api";
import BloodDonationForm from "../components/BloodDonationForm";

export default function NGODashboard() {
  const [selectedRegion, setSelectedRegion] = useState("Chennai");
  const [foodDonations, setFoodDonations] = useState<any[]>([]);
  const [confirmedPickups, setConfirmedPickups] = useState<string[]>([]);

  useEffect(() => {
    let subscription: any = null;

    const loadDonations = async () => {
      const dbDonations = await fetchFoodDonationsByRegion(selectedRegion);
      const mappedDonations = dbDonations.map(mapDonationToFrontend);
      setFoodDonations(mappedDonations.filter((d: any) => d.status === "available"));
    };

    loadDonations();

    // Subscribe to realtime updates for this region's food donations
    subscription = supabase
      .channel(`public:food_donations:region=${selectedRegion}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'food_donations', filter: `region=eq.${selectedRegion}` }, () => {
        console.log('Realtime update received for food_donations.');
        loadDonations(); // Refresh the list from the database
      })
      .subscribe();

    return () => {
      if (subscription) supabase.removeChannel(subscription);
    };
  }, [selectedRegion]);

  const handleConfirmPickup = (donationId: string) => {
    setConfirmedPickups(prev => [...prev, donationId]);
    toast.success("Pickup confirmed! Donor will be notified. Start location tracking to navigate.");
  };

  const isPickupConfirmed = (donationId: string) => {
    return confirmedPickups.includes(donationId);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-orange-600 to-red-600 rounded-lg flex items-center justify-center">
                <Heart className="h-6 w-6 text-white" />
              </div>
              <span className="text-xl font-bold">NGO Dashboard</span>
            </Link>
            <div className="flex items-center gap-4">
              <BloodDonationForm />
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
          <Card className="p-6 bg-gradient-to-br from-blue-50 to-cyan-50">
            <User className="h-8 w-8 text-blue-600 mb-2" />
            <div className="text-2xl font-bold text-blue-600">15,300</div>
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

        {/* Food Donation Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {foodDonations.map((donation) => {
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
                      <Badge className="w-full justify-center py-2 bg-blue-600">
                        Pickup Confirmed
                      </Badge>
                      <p className="text-xs text-center text-gray-600">
                        Start location tracking to navigate
                      </p>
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
