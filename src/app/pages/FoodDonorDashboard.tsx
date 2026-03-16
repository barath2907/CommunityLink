import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router";
import {
  User,
  LogOut,
  Utensils,
  Upload,
  Camera,
  MapPin,
  Clock,
  Package,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowLeft,
  Navigation,
  Zap,
  CalendarClock
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Card } from "../components/ui/card";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import VoiceInput from "../components/VoiceInput";
import { foodTypes, tamilNaduRegions } from "../data/mockData";
import { toast } from "sonner";
import { createFoodDonation, fetchFoodDonationsByRegion, mapDonationToFrontend } from "../services/api";
import { getUserData } from "../utils/api";
import Logo from "../components/Logo";
import { supabase } from "../../lib/supabase";
import SwiggyTrackingView from "../components/SwiggyTrackingView";
import FlipkartTrackingView from "../components/FlipkartTrackingView";
import BloodDonationForm from "../components/BloodDonationForm";
import BloodDonationAlerts from "../components/BloodDonationAlerts";
import SOSButton from "../components/SOSButton";
import SOSAlerts from "../components/SOSAlerts";

export default function FoodDonorDashboard() {
  const navigate = useNavigate();
  const [donor, setDonor] = useState<any>(null);
  const [foodType, setFoodType] = useState("");
  const [quantity, setQuantity] = useState("");
  const [pickupTime, setPickupTime] = useState("");
  const [location, setLocation] = useState("Chennai");
  const [description, setDescription] = useState("");
  const [foodImage, setFoodImage] = useState<File | null>(null);
  const [donationType, setDonationType] = useState<'quick' | 'scheduled'>('quick');

  const [donations, setDonations] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [trackingDonation, setTrackingDonation] = useState<any | null>(null);
  const [ngoPosition, setNgoPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [trackingMode, setTrackingMode] = useState<'swiggy' | 'flipkart'>('flipkart');

  useEffect(() => {
    const user = getUserData();
    if (user) {
      setDonor(user);
      loadDonations(user.region || 'Chennai');
    } else if (!localStorage.getItem('user_data')) {
      navigate('/login?role=donor');
    }
  }, [navigate]);

  // Listen for realtime status changes on donor's donations
  useEffect(() => {
    if (!donor) return;
    const region = donor.region || location;
    const channel = supabase
      .channel(`donor-food-updates-${region}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'food_donations',
        filter: `region=eq.${region}`
      }, (payload) => {
        const updated = payload.new as any;
        if (updated.status === 'picked') {
          toast.success(`🎉 NGO "${updated.ngo_name || 'Volunteer'}" is coming to collect your ${updated.food_type}!`, { duration: 8000 });
          setTrackingDonation(updated);
          loadDonations(region);
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [donor, location]);

  // Simulate NGO approaching when tracking
  useEffect(() => {
    if (!trackingDonation) return;
    const interval = setInterval(() => {
      setNgoPosition({
        lat: 13.0827 + (Math.random() - 0.5) * 0.01,
        lng: 80.2707 + (Math.random() - 0.5) * 0.01
      });
    }, 3000);
    return () => clearInterval(interval);
  }, [trackingDonation]);

  const loadDonations = async (region: string) => {
    const dbDonations = await fetchFoodDonationsByRegion(region);
    const mapped = dbDonations.map(mapDonationToFrontend);
    setDonations(mapped);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Image size should be less than 5MB");
        return;
      }
      setFoodImage(file);
      toast.success("Image uploaded successfully");
    }
  };

  const handleSubmitDonation = async () => {
    if (!foodType || !quantity || !description) {
      toast.error("Please fill all required fields");
      return;
    }
    if (donationType === 'scheduled' && !pickupTime) {
      toast.error("Please select a pickup time for scheduled donation");
      return;
    }

    setIsSubmitting(true);
    try {
      await createFoodDonation({
        id: crypto.randomUUID(),
        donor_name: donor?.name || "Anonymous Donor",
        food_type: foodType,
        quantity: quantity,
        pickup_time: donationType === 'quick' ? new Date().toISOString() : new Date(pickupTime).toISOString(),
        location: description,
        region: location,
        status: "available",
        posted_at: new Date().toISOString(),
        donation_type: donationType,
      });

      toast.success("Food donation posted successfully! NGOs will be notified.");

      // Reset form
      setFoodType("");
      setQuantity("");
      setPickupTime("");
      setDescription("");
      setFoodImage(null);
      if (donor) loadDonations(donor.region || location);
    } catch (e: any) {
      console.error('Full Supabase error:', e);
      toast.error(`Failed to post donation: ${e?.message || e?.details || JSON.stringify(e)}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "available":
        return <Badge className="bg-green-600">Available</Badge>;
      case "picked":
        return <Badge className="bg-orange-500">Picked Up</Badge>;
      case "expired":
        return <Badge variant="secondary">Expired</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white pb-20">
      <BloodDonationAlerts region={donor?.region || location} />
      <SOSAlerts region={donor?.region || location} currentUserId={donor?.id || donor?.phone || ""} />
      {/* Live tracking overlay when NGO has accepted */}
      {trackingDonation && (() => {
        // Map donation to a booking-like object for the tracking components
        const fakeDonationBooking = {
          id: trackingDonation.id,
          otp: trackingDonation.id.slice(-4), // Stable OTP based on ID since food_donations table doesn't have an otp column
          status: 'accepted',
          service: trackingDonation.food_type || 'Food Pickup',
          date: trackingDonation.pickup_time || new Date().toISOString(),
          time: new Date(trackingDonation.pickup_time || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          address: trackingDonation.location || trackingDonation.region || 'Pickup Location',
          total_price: '0',
          provider: {
            name: trackingDonation.ngo_name || 'NGO Volunteer',
            service: 'Food Collection & Delivery',
            phone: '+919876543210',
            imageUrl: 'https://i.pravatar.cc/150?u=ngo-volunteer',
          },
          provider_name: trackingDonation.ngo_name || 'NGO Volunteer',
          details: {
            address: trackingDonation.location || trackingDonation.region || 'Pickup Location',
            totalPrice: '0',
          },
        };

        return trackingMode === 'swiggy' ? (
          <div className="fixed inset-0 z-50">
            <div className="absolute top-4 right-4 z-[60]">
              <Button size="sm" variant="outline" className="bg-white shadow-md" onClick={() => setTrackingMode('flipkart')}>
                Switch to Timeline View
              </Button>
            </div>
            <SwiggyTrackingView booking={fakeDonationBooking} onClose={() => setTrackingDonation(null)} />
          </div>
        ) : (
          <div className="fixed inset-0 z-50 bg-white overflow-auto">
            <div className="absolute top-4 right-4 z-[60]">
              <Button size="sm" variant="outline" className="bg-white shadow-md" onClick={() => setTrackingMode('swiggy')}>
                Switch to Map View
              </Button>
            </div>
            <FlipkartTrackingView booking={fakeDonationBooking} onClose={() => setTrackingDonation(null)} />
          </div>
        );
      })()}

      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Logo />
            <div className="flex items-center gap-4">
              <SOSButton 
                userId={donor?.id || donor?.phone || ""} 
                userName={donor?.name || "Donor"} 
                userRole="donor" 
                region={donor?.region || location} 
              />
              <BloodDonationForm region={donor?.region || location} requester_id={donor?.id} requester_role="donor" />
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
          <h1 className="text-3xl font-bold mb-2">Welcome, {donor?.name || 'Food Donor'}!</h1>
          <p className="text-gray-600">Post your surplus food to help the community</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="p-6 bg-gradient-to-br from-green-50 to-emerald-50">
            <Utensils className="h-8 w-8 text-green-600 mb-2" />
            <div className="text-2xl font-bold text-green-600">{donations.length}</div>
            <div className="text-sm text-gray-600">Total Donations</div>
          </Card>
          <Card className="p-6 bg-gradient-to-br from-orange-50 to-cyan-50">
            <Package className="h-8 w-8 text-orange-500 mb-2" />
            <div className="text-2xl font-bold text-orange-500">
              {donations.reduce((acc, curr) => {
                const qty = parseInt(curr.quantity);
                return acc + (isNaN(qty) ? 0 : qty);
              }, 0)}
            </div>
            <div className="text-sm text-gray-600">Servings Donated</div>
          </Card>
          <Card className="p-6 bg-gradient-to-br from-amber-50 to-pink-50">
            <CheckCircle2 className="h-8 w-8 text-amber-500 mb-2" />
            <div className="text-2xl font-bold text-amber-500">
              {donations.length > 0 ? Math.round((donations.filter(d => d.status === 'picked').length / donations.length) * 100) : 0}%
            </div>
            <div className="text-sm text-gray-600">Pickup Success Rate</div>
          </Card>
        </div>

        <Tabs defaultValue="upload" className="space-y-6">
          <TabsList className="grid w-full md:w-auto md:inline-grid grid-cols-2">
            <TabsTrigger value="upload">Upload Food</TabsTrigger>
            <TabsTrigger value="history">Donation History</TabsTrigger>
          </TabsList>

          {/* Upload Food Form */}
          <TabsContent value="upload">
            <Card className="p-8">
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                <Upload className="h-6 w-6 text-green-600" />
                Post Surplus Food
              </h2>

              <div className="space-y-6">
                {/* Donation Type Toggle */}
                <div>
                  <Label className="mb-3 block">Donation Type *</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => setDonationType('quick')}
                      className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${donationType === 'quick'
                        ? 'border-orange-500 bg-orange-50 shadow-md'
                        : 'border-gray-200 hover:border-gray-300'
                        }`}
                    >
                      <Zap className={`h-8 w-8 ${donationType === 'quick' ? 'text-orange-500' : 'text-gray-400'}`} />
                      <span className={`font-semibold ${donationType === 'quick' ? 'text-orange-700' : 'text-gray-600'}`}>Quick Donation</span>
                      <span className="text-xs text-gray-500">Pickup now / ASAP</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDonationType('scheduled')}
                      className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${donationType === 'scheduled'
                        ? 'border-green-500 bg-green-50 shadow-md'
                        : 'border-gray-200 hover:border-gray-300'
                        }`}
                    >
                      <CalendarClock className={`h-8 w-8 ${donationType === 'scheduled' ? 'text-green-500' : 'text-gray-400'}`} />
                      <span className={`font-semibold ${donationType === 'scheduled' ? 'text-green-700' : 'text-gray-600'}`}>Scheduled Donation</span>
                      <span className="text-xs text-gray-500">Set a pickup time</span>
                    </button>
                  </div>
                </div>

                {/* Food Type */}
                <div>
                  <Label htmlFor="foodType" className="flex items-center gap-2">
                    <Utensils className="h-4 w-4" />
                    Food Type *
                  </Label>
                  <Select value={foodType} onValueChange={setFoodType}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select food type" />
                    </SelectTrigger>
                    <SelectContent>
                      {foodTypes.map(type => (
                        <SelectItem key={type} value={type}>{type}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  {/* Quantity */}
                  <div>
                    <Label htmlFor="quantity" className="flex items-center gap-2">
                      <Package className="h-4 w-4" />
                      Quantity (servings) *
                    </Label>
                    <Input
                      id="quantity"
                      type="number"
                      placeholder="e.g., 50"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      className="mt-1"
                    />
                  </div>

                  {/* Pickup Time — only for Scheduled */}
                  {donationType === 'scheduled' && (
                    <div>
                      <Label htmlFor="pickupTime" className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        Pickup Time *
                      </Label>
                      <Input
                        id="pickupTime"
                        type="datetime-local"
                        value={pickupTime}
                        onChange={(e) => setPickupTime(e.target.value)}
                        min={new Date().toISOString().slice(0, 16)}
                        className="mt-1"
                      />
                    </div>
                  )}
                </div>

                {/* Location */}
                <div>
                  <Label htmlFor="location" className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Location *
                  </Label>
                  <Select value={location} onValueChange={setLocation}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {tamilNaduRegions.map(region => (
                        <SelectItem key={region} value={region}>{region}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Description with Voice Input */}
                <div>
                  <Label htmlFor="description">Food Description *</Label>
                  <div className="flex gap-2 mt-1">
                    <Textarea
                      id="description"
                      placeholder="Describe the food items (voice input available)"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={4}
                      className="flex-1"
                    />
                    <VoiceInput
                      onTranscript={(text: string) => setDescription(prev => prev + " " + text)}
                      language="ta-IN"
                    />
                  </div>
                </div>

                {/* Image Upload */}
                <div>
                  <Label htmlFor="image" className="flex items-center gap-2">
                    <Camera className="h-4 w-4" />
                    Food Image (Optional)
                  </Label>
                  <div className="mt-1">
                    <Input
                      id="image"
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                    />
                    {foodImage && (
                      <p className="text-sm text-green-600 mt-2">
                        ✓ {foodImage.name}
                      </p>
                    )}
                  </div>
                </div>

                {/* Info Box */}
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <div className="flex gap-3">
                    <AlertCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-green-900">
                      <p className="font-medium mb-1">Food Safety Guidelines</p>
                      <ul className="list-disc list-inside space-y-1">
                        <li>Ensure food is prepared within the last 4 hours</li>
                        <li>Store food at appropriate temperature</li>
                        <li>Package food properly before donation</li>
                        <li>Mention any allergen information</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={handleSubmitDonation}
                  disabled={isSubmitting}
                  className="w-full bg-green-600 hover:bg-green-700 text-lg py-6"
                >
                  {isSubmitting ? "Posting..." : "Post Food Donation"}
                </Button>
              </div>
            </Card>
          </TabsContent>

          {/* Donation History */}
          <TabsContent value="history" className="space-y-4">
            {donations.map(donation => (
              <Card key={donation.id} className="p-6">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <h3 className="text-xl font-semibold">{donation.foodType}</h3>
                      {getStatusBadge(donation.status)}
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-gray-600">
                        <Package className="h-4 w-4" />
                        <span>{donation.quantity}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Clock className="h-4 w-4" />
                        <span>Pickup: {donation.pickupTime}</span>
                      </div>
                      {donation.status === "picked" && donation.ngo && (
                        <div className="flex items-start gap-2 text-green-700">
                          <CheckCircle2 className="h-4 w-4 mt-0.5" />
                          <div>
                            <div>Picked by: {donation.ngo}</div>
                            <div className="text-xs">At: {donation.pickedAt}</div>
                          </div>
                        </div>
                      )}
                      {donation.status === "expired" && (
                        <div className="flex items-center gap-2 text-gray-500">
                          <XCircle className="h-4 w-4" />
                          <span>Not picked up in time</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-sm text-gray-600">
                    ID: {donation.id}
                  </div>
                </div>
              </Card>
            ))}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
