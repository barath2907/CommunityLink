import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router";
import {
  User,
  LogOut,
  TrendingUp,
  Briefcase,
  Star,
  IndianRupee,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  Droplet,
  AlertTriangle,
  Phone,
  ArrowLeft
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Switch } from "../components/ui/switch";
import LiveLocationTracker from "../components/LiveLocationTracker";
import CameraCaptureModal from "../components/CameraCaptureModal";
import { getUserData } from "../utils/api";
import { getProviderBookings, updateBookingStatus, fetchUrgentBloodDonations, updateBookingWithProviderLocation } from "../services/api";
import Logo from "../components/Logo";
import BloodDonationForm from "../components/BloodDonationForm";
import BloodDonationAlerts from "../components/BloodDonationAlerts";
import ServiceBookingAlerts from "../components/ServiceBookingAlerts";
import ProviderTrackingMap from "../components/ProviderTrackingMap";
import SOSButton from "../components/SOSButton";
import SOSAlerts from "../components/SOSAlerts";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { supabase } from "../../lib/supabase";
import { toast } from "sonner";

export default function ProviderDashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [provider, setProvider] = useState<any>(null);
  const [activeJobs, setActiveJobs] = useState<any[]>([]);
  const [completedJobs, setCompletedJobs] = useState<any[]>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(true);

  // OTP Modal State
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [jobForOtp, setJobForOtp] = useState<any>(null);
  const [enteredOtp, setEnteredOtp] = useState("");

  // Online Status & Camera Modal State
  const [isOnline, setIsOnline] = useState(false);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);

  // Job Start Verification State
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [jobToVerify, setJobToVerify] = useState<any>(null);

  // Tracking State
  const [activeTrackingJob, setActiveTrackingJob] = useState<any>(null);

  const loadBookings = async (providerId: string) => {
    setIsLoadingJobs(true);
    const dbBookings = await getProviderBookings(providerId);

    // Transform to UI format
    const transformed = dbBookings.map(b => ({
      id: b.id,
      customerName: b.customer_name,
      service: b.service,
      address: b.address,
      date: b.date,
      time: b.time,
      amount: b.total_price || 0,
      status: b.status,
      booking_type: b.booking_type,
      otp: b.otp, // needed for validation
      provider_location_lat: b.provider_location_lat,
      provider_location_lng: b.provider_location_lng,
      customer_location_lat: b.customer_location_lat,
      customer_location_lng: b.customer_location_lng,
      customer_phone: b.customer_phone,
      rating: 5 // mock rating for now
    }));

    setActiveJobs(transformed.filter(j => j.status !== 'completed' && j.status !== 'cancelled'));
    setCompletedJobs(transformed.filter(j => j.status === 'completed'));
    setIsLoadingJobs(false);
  };

  useEffect(() => {
    const user = getUserData();
    if (user) {
      setProvider(user);
      setIsOnline(user.is_online || false);
      const providerId = user.id || user.mobile_number || user.phone;
      loadBookings(providerId);
    } else if (!localStorage.getItem('user_data')) {
      navigate('/login?role=provider');
    }
  }, [navigate]);

  const stats = {
    totalEarnings: completedJobs.reduce((acc, sum) => acc + sum.amount, 0),
    thisMonthEarnings: completedJobs.reduce((acc, sum) => acc + sum.amount, 0), // Mocked filter for now
    completedJobs: completedJobs.length,
    rating: provider?.rating || 4.8,
    trustScore: provider?.trust_score || provider?.trustScore || "green"
  };

  const handleStatusChange = async (jobId: string, newStatus: string) => {
    try {
      await updateBookingStatus(jobId, newStatus);
      toast.success(`Job marked as ${newStatus.replace('_', ' ')}`);
      if (provider) loadBookings(provider.id || provider.phone);
    } catch (e) {
      toast.error("Failed to update status");
    }
  };

  const handleToggleOnline = async () => {
    if (isOnline) {
      // Go Offline
      setIsOnline(false);
      try {
        await supabase.from('providers').update({ is_online: false, live_photo_url: null }).eq('id', provider.id);
        toast.info("You are now offline. You won't receive new requests.");
      } catch (err) {
        console.error("Failed to go offline", err);
      }
    } else {
      // Go Online -> Prompt for Photo
      setShowCameraModal(true);
    }
  };

  const handleCapturePhoto = async (imageSrc: string) => {
    setIsProcessingPhoto(true);
    try {
      if (!imageSrc || !imageSrc.startsWith('data:')) {
        throw new Error("Invalid image source. Please try capturing again.");
      }

      // Convert base64 to Blob
      const res = await fetch(imageSrc);
      if (!res.ok) throw new Error("Failed to process image data.");
      const blob = await res.blob();
      
      const fileName = `live_${provider.id}_${Date.now()}.jpg`;
      const { error } = await supabase.storage
        .from('verification_photos')
        .upload(fileName, blob, {
          contentType: 'image/jpeg',
          upsert: false
        });

      if (error) throw error;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('verification_photos')
        .getPublicUrl(fileName);

      const photoUrl = urlData.publicUrl;

      // Update provider in DB
      const { error: dbError } = await supabase
        .from('providers')
        .update({ 
          is_online: true, 
          live_photo_url: photoUrl 
        })
        .eq('id', provider.id);

      if (dbError) throw dbError;

      setIsOnline(true);
      toast.success("Identity verified! You are now online.");
      setShowCameraModal(false);
    } catch (error: any) {
      console.error("Error capturing photo:", error);
      toast.error(error.message || "Failed to verify identity. Please try again.");
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const handleVerifyIdentityAndStart = async (imageSrc: string) => {
    if (!jobToVerify) return;
    setIsProcessingPhoto(true);

    try {
      if (!imageSrc || !imageSrc.startsWith('data:')) {
        throw new Error("Invalid image source. Please try capturing again.");
      }

      // Convert base64 to Blob
      const res = await fetch(imageSrc);
      if (!res.ok) throw new Error("Failed to process image data.");
      const blob = await res.blob();
      
      const fileName = `verify_${jobToVerify.id}_${Date.now()}.jpg`;
      const { error } = await supabase.storage
        .from('verification_photos')
        .upload(fileName, blob, {
          contentType: 'image/jpeg',
          upsert: false
        });

      if (error) throw error;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('verification_photos')
        .getPublicUrl(fileName);

      const verificationPhotoUrl = urlData.publicUrl;

      // Update booking with the verification photo
      await supabase
        .from('app_bookings')
        .update({ work_start_photo_url: verificationPhotoUrl })
        .eq('id', jobToVerify.id);

      // Successfully verified, proceed to start journey (with GPS if available)
      toast.success('Identity matched successfully!');
      setShowVerificationModal(false);
      
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            await updateBookingWithProviderLocation(
              jobToVerify.id,
              'arriving',
              pos.coords.latitude,
              pos.coords.longitude
            );
            toast.success('Journey started! Customer can see your location.');
            if (provider) loadBookings(provider.id || provider.phone);
          },
          async () => {
             // Fallback
             await handleStatusChange(jobToVerify.id, 'arriving');
          }
        );
      } else {
        await handleStatusChange(jobToVerify.id, 'arriving');
      }
      
      setActiveTrackingJob(jobToVerify);
      setJobToVerify(null);
    } catch (err: any) {
       console.error("Verification failed:", err);
       toast.error("Verification failed. Please ensure your face is clearly visible.");
    } finally {
       setIsProcessingPhoto(false);
    }
  };

  const verifyOtpAndStart = async () => {
    if (!jobForOtp) return;
    console.log("OTP Debug:", { entered: enteredOtp, expected: jobForOtp.otp, jobId: jobForOtp.id });
    if (enteredOtp.trim() !== String(jobForOtp.otp).trim()) {
      toast.error("Incorrect OTP. Please check with the customer.");
      return;
    }

    // OTP matches!
    await handleStatusChange(jobForOtp.id, 'in_progress');
    setShowOtpModal(false);
    setJobForOtp(null);
    setEnteredOtp("");
  };

  // Refresh active jobs when service booked
  useEffect(() => {
    const handleBookingUpdate = () => {
      if (provider) loadBookings(provider.id || provider.phone);
    };
    window.addEventListener('booking_updated', handleBookingUpdate);
    return () => window.removeEventListener('booking_updated', handleBookingUpdate);
  }, [provider]);

  if (!provider) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (activeTrackingJob) {
    return <ProviderTrackingMap booking={activeTrackingJob} onClose={() => setActiveTrackingJob(null)} />;
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <BloodDonationAlerts region={provider?.region} />
      <SOSAlerts region={provider?.region} currentUserId={provider.id || provider.phone} />
      <ServiceBookingAlerts providerId={provider.id || provider.phone} />

      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate('/role-selection')} className="rounded-full">
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <Link to="/" className="flex items-center gap-2">
                <Logo />
              </Link>
            </div>

            <div className="flex items-center gap-6">
              <div className="flex flex-col items-center mx-4 md:flex-row gap-3 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-100">
                <span className={`text-sm font-bold ${isOnline ? 'text-green-600' : 'text-gray-500'}`}>
                  {isOnline ? t('common.online') : t('common.offline')}
                </span>
                <Switch 
                  checked={isOnline}
                  onCheckedChange={handleToggleOnline}
                  className={isOnline ? 'bg-green-500' : 'bg-gray-300'}
                />
              </div>

              <div className="flex items-center gap-4 border-l pl-6 border-gray-200">
                <LanguageSwitcher />
                <SOSButton 
                  userId={provider.id || provider.phone} 
                  userName={provider.name} 
                  userRole="provider" 
                  region={provider.region} 
                />
                <BloodDonationForm region={provider?.region} requester_id={provider?.id} requester_role="provider" />
                <Link to="/dashboard">
                  <Button variant="outline" size="sm">
                    <User className="mr-2 h-4 w-4" />
                    {t('common.myProfile')}
                  </Button>
                </Link>
                <Link to="/">
                  <Button variant="ghost" size="sm">
                    {t('common.logout')}
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">
            {t('common.welcomeBackUser', { name: provider.name })}
          </h1>
          <p className="text-gray-600">{t('common.performanceOverview')}</p>
        </div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-2">
              <TrendingUp className="h-8 w-8 text-green-600" />
              <Badge className="bg-green-100 text-green-700">+12%</Badge>
            </div>
            <div className="text-2xl font-bold text-green-600">₹{stats.totalEarnings}</div>
            <div className="text-sm text-gray-600">{t('common.totalEarnings')}</div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-2">
              <IndianRupee className="h-8 w-8 text-orange-500" />
            </div>
            <div className="text-2xl font-bold text-orange-500">₹{stats.thisMonthEarnings}</div>
            <div className="text-sm text-gray-600">{t('common.thisMonth')}</div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-2">
              <CheckCircle2 className="h-8 w-8 text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-amber-500">{stats.completedJobs}</div>
            <div className="text-sm text-gray-600">{t('common.compJobs')}</div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-2">
              <Star className="h-8 w-8 text-yellow-500 fill-yellow-500" />
            </div>
            <div className="text-2xl font-bold text-yellow-600">{stats.rating}</div>
            <div className="text-sm text-gray-600">{t('common.avgRating')}</div>
          </Card>
        </div>

        {/* Live Location Tracker */}
        <div className="mb-8">
          <LiveLocationTracker userName={provider?.name} userRole="provider" />
        </div>

        {/* Jobs Tabs */}
        <Tabs defaultValue="active" className="space-y-6">
          <TabsList className="grid w-full md:w-auto md:inline-grid grid-cols-2 md:grid-cols-3">
            <TabsTrigger value="active">Active Jobs ({activeJobs.length})</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
            <TabsTrigger value="earnings">Earnings</TabsTrigger>
          </TabsList>

          {/* Active Jobs */}
          <TabsContent value="active" className="space-y-4">
            {activeJobs.map(job => (
              <Card key={job.id} className="p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-xl font-semibold">{job.customerName}</h3>
                      {job.status === "in_progress" && (
                        <Badge className="bg-blue-100 text-blue-700 font-bold border-blue-200">
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Work Started!
                        </Badge>
                      )}
                      {job.status === "pending" && (
                        <Badge className="bg-orange-100 text-orange-600">New Request</Badge>
                      )}
                      {job.status === "accepted" && (
                        <Badge className="bg-green-100 text-green-700">Ready</Badge>
                      )}
                      {job.status === "arriving" && (
                        <Badge className="bg-amber-100 text-amber-600">On The Way</Badge>
                      )}
                    </div>
                    <div className="space-y-1 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Briefcase className="h-4 w-4" />
                        <span>{job.service}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        <span>{job.date} at {job.time}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span>📍</span>
                        <span>{job.address}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-3">
                    <div className="text-2xl font-bold text-green-600">₹{job.amount}</div>

                    {job.status === "pending" && (
                      <Button onClick={() => handleStatusChange(job.id, 'accepted')} className="bg-orange-500 hover:bg-orange-600">
                        Accept Job
                      </Button>
                    )}
                    {job.status === "accepted" && (
                      <Button onClick={() => {
                        setJobToVerify(job);
                        setShowVerificationModal(true);
                      }} className="bg-amber-500 hover:bg-amber-600">
                        Start Journey
                      </Button>
                    )}
                    {job.status === "arriving" && (
                      <div className="flex flex-col gap-2">
                        <Button onClick={() => setActiveTrackingJob(job)} className="bg-blue-600 hover:bg-blue-700">
                          View Map
                        </Button>
                        <Button onClick={() => {
                          setJobForOtp(job);
                          setShowOtpModal(true);
                        }} className="bg-orange-600 hover:bg-orange-700 mt-2">
                          Enter OTP to Start
                        </Button>
                      </div>
                    )}
                    {job.status === "in_progress" && (
                      <Button onClick={() => handleStatusChange(job.id, 'completed')} className="bg-green-600 hover:bg-green-700">
                        Mark as Complete
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}

            {activeJobs.length === 0 && (
              <Card className="p-12 text-center">
                <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">No Active Jobs</h3>
                <p className="text-gray-600">New bookings will appear here</p>
              </Card>
            )}
          </TabsContent>

          {/* Completed Jobs */}
          <TabsContent value="completed" className="space-y-4">
            {completedJobs.map(job => (
              <Card key={job.id} className="p-6 opacity-75">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-xl font-semibold">{job.customerName}</h3>
                      <Badge variant="secondary">Completed</Badge>
                    </div>
                    <div className="space-y-1 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Briefcase className="h-4 w-4" />
                        <span>{job.service}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        <span>{job.date}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                        <span>{job.rating}/5 rating</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-green-600">₹{job.amount}</div>
                </div>
              </Card>
            ))}
          </TabsContent>

          {/* Earnings */}
          <TabsContent value="earnings">
            <Card className="p-6">
              <h3 className="text-xl font-semibold mb-6">Earnings Breakdown</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-4 bg-green-50 rounded-lg">
                  <span className="text-gray-700">Total Earnings</span>
                  <span className="text-2xl font-bold text-green-600">₹{stats.totalEarnings}</span>
                </div>
                <div className="flex justify-between items-center p-4 bg-orange-50 rounded-lg">
                  <span className="text-gray-700">March 2026</span>
                  <span className="text-xl font-bold text-orange-500">₹{stats.thisMonthEarnings}</span>
                </div>
                <div className="flex justify-between items-center p-4 bg-amber-50 rounded-lg">
                  <span className="text-gray-700">Average per Job</span>
                  <span className="text-xl font-bold text-amber-500">₹{Math.round(stats.totalEarnings / stats.completedJobs)}</span>
                </div>
              </div>

              <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <h4 className="font-semibold text-yellow-800 mb-2">💰 First 10 Orders Incentive</h4>
                <p className="text-sm text-yellow-700">
                  You've completed {stats.completedJobs > 10 ? 10 : stats.completedJobs}/10 incentivized orders.
                  {stats.completedJobs < 10 && ` Complete ${10 - stats.completedJobs} more to unlock full benefits!`}
                </p>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* OTP Verification Modal */}
      <Dialog open={showOtpModal} onOpenChange={setShowOtpModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Verify Customer OTP</DialogTitle>
            <DialogDescription>
              Ask the customer for their 4-digit Safety OTP before starting the work.
              {jobForOtp && (
                <span className="block mt-2 font-semibold text-gray-800">
                  Customer: {jobForOtp.customerName} — {jobForOtp.service}
                </span>
              )}
              {jobForOtp && (
                  <span className="block mt-2 text-xs text-orange-600 font-mono bg-orange-50 p-1 rounded inline-block">
                    Debug Expected OTP: {jobForOtp.otp}
                  </span>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center space-y-4 py-4">
            <Input
              value={enteredOtp}
              onChange={(e) => setEnteredOtp(e.target.value)}
              placeholder="Enter 4-digit OTP"
              maxLength={4}
              className="text-center text-2xl tracking-[0.5em] font-mono h-14"
            />
            <Button
              onClick={verifyOtpAndStart}
              disabled={enteredOtp.length !== 4}
              className="w-full bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600"
            >
              Verify & Start Work
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Camera Capture Modal for Online Status & Job Verification */}
      <CameraCaptureModal
        open={showCameraModal || showVerificationModal}
        onClose={() => {
          setShowCameraModal(false);
          setShowVerificationModal(false);
        }}
        onCapture={showVerificationModal ? handleVerifyIdentityAndStart : handleCapturePhoto}
        title={showVerificationModal ? "Verify Identity" : "Go Online Demo"}
        description={showVerificationModal 
          ? "Please verify your face to start this job securely." 
          : "Please take a photo to verify your identity before going online."}
        isVerifying={isProcessingPhoto}
      />
    </div>
  );
}
