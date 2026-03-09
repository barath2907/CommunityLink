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
  Phone
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import LiveLocationTracker from "../components/LiveLocationTracker";
import { getUserData } from "../utils/api";
import { getProviderBookings, updateBookingStatus, fetchUrgentBloodDonations } from "../services/api";
import { supabase } from "../../lib/supabase";
import { toast } from "sonner";

export default function ProviderDashboard() {
  const navigate = useNavigate();
  const [provider, setProvider] = useState<any>(null);
  const [activeJobs, setActiveJobs] = useState<any[]>([]);
  const [completedJobs, setCompletedJobs] = useState<any[]>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(true);
  
  // OTP Modal State
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [jobForOtp, setJobForOtp] = useState<any>(null);
  const [enteredOtp, setEnteredOtp] = useState("");
  
  // Blood Donation State
  const [bloodAlerts, setBloodAlerts] = useState<any[]>([]);

  const loadAlerts = async () => {
    const alerts = await fetchUrgentBloodDonations();
    setBloodAlerts(alerts);
  };

  useEffect(() => {
    loadAlerts();

    // Subscribe to realtime blood requests
    const bloodSub = supabase
      .channel('public:blood_alerts')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'app_blood_donations' }, (payload) => {
        if (payload.new.status === 'active') {
          console.log('New Blood Donation Alert Received!', payload.new);
          toast.error(`URGENT: ${payload.new.blood_group} Blood Needed at ${payload.new.hospital_name}!`, { 
            duration: 10000,
            icon: <Droplet className="h-5 w-5 text-red-500 fill-red-500" />
          });
          setBloodAlerts(prev => [payload.new, ...prev]);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(bloodSub);
    };
  }, []);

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
      loadBookings(user.id || user.phone);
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

  const verifyOtpAndStart = async () => {
    if (!jobForOtp) return;
    if (enteredOtp !== jobForOtp.otp) {
      toast.error("Incorrect OTP. Please check with the customer.");
      return;
    }
    
    // OTP matches!
    await handleStatusChange(jobForOtp.id, 'in_progress');
    setShowOtpModal(false);
    setJobForOtp(null);
    setEnteredOtp("");
  };

  if (!provider) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-pink-600 rounded-lg flex items-center justify-center">
                <Briefcase className="h-6 w-6 text-white" />
              </div>
              <span className="text-xl font-bold">Provider Dashboard</span>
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Welcome Back, {provider.name}!</h1>
          <p className="text-gray-600">Here's your performance overview</p>
        </div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-2">
              <TrendingUp className="h-8 w-8 text-green-600" />
              <Badge className="bg-green-100 text-green-700">+12%</Badge>
            </div>
            <div className="text-2xl font-bold text-green-600">₹{stats.totalEarnings}</div>
            <div className="text-sm text-gray-600">Total Earnings</div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-2">
              <IndianRupee className="h-8 w-8 text-blue-600" />
            </div>
            <div className="text-2xl font-bold text-blue-600">₹{stats.thisMonthEarnings}</div>
            <div className="text-sm text-gray-600">This Month</div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-2">
              <CheckCircle2 className="h-8 w-8 text-purple-600" />
            </div>
            <div className="text-2xl font-bold text-purple-600">{stats.completedJobs}</div>
            <div className="text-sm text-gray-600">Completed Jobs</div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-2">
              <Star className="h-8 w-8 text-yellow-500 fill-yellow-500" />
            </div>
            <div className="text-2xl font-bold text-yellow-600">{stats.rating}</div>
            <div className="text-sm text-gray-600">Average Rating</div>
          </Card>
        </div>

        {/* Live Location Tracker */}
        <div className="mb-8">
          <LiveLocationTracker userName={provider.name} userRole="provider" />
        </div>

        {/* URGENT BLOOD DONATION ALERTS */}
        {bloodAlerts.length > 0 && (
          <div className="mb-6 space-y-4">
            {bloodAlerts.map((alert) => (
              <Card key={alert.id} className="p-4 border-l-4 border-l-red-600 bg-red-50/50">
                <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-red-100 rounded-full">
                      <Droplet className="h-6 w-6 text-red-600 fill-red-200" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Badge className="bg-red-600 hover:bg-red-700 animate-pulse">
                          {alert.urgency === 'critical' ? 'CRITICAL EMERGENCY' : 'URGENT'}
                        </Badge>
                        <span className="font-bold text-red-700 text-lg">{alert.blood_group} Blood Needed</span>
                      </div>
                      <p className="text-gray-800 font-medium">Patient: {alert.requester_name}</p>
                      <p className="text-gray-600 text-sm">
                        <span className="font-semibold">Hospital:</span> {alert.hospital_name} | {alert.location}
                      </p>
                      {alert.units_required > 1 && (
                        <p className="text-sm font-semibold text-red-800 mt-1">Units Required: {alert.units_required}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <a href={`tel:${alert.requester_phone}`}>
                      <Button className="w-full bg-red-600 hover:bg-red-700 shadow-sm gap-2">
                        <Phone className="h-4 w-4" />
                        Call {alert.requester_phone}
                      </Button>
                    </a>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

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
                        <Badge className="bg-orange-100 text-orange-700">
                          <Clock className="h-3 w-3 mr-1" />
                          In Progress
                        </Badge>
                      )}
                      {job.status === "pending" && (
                        <Badge className="bg-blue-100 text-blue-700">New Request</Badge>
                      )}
                      {job.status === "accepted" && (
                        <Badge className="bg-green-100 text-green-700">Ready</Badge>
                      )}
                      {job.status === "arriving" && (
                        <Badge className="bg-purple-100 text-purple-700">On The Way</Badge>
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
                      <Button onClick={() => handleStatusChange(job.id, 'accepted')} className="bg-blue-600 hover:bg-blue-700">
                        Accept Job
                      </Button>
                    )}
                    {job.status === "accepted" && (
                      <Button onClick={() => handleStatusChange(job.id, 'arriving')} className="bg-purple-600 hover:bg-purple-700">
                        Start Journey
                      </Button>
                    )}
                    {job.status === "arriving" && (
                      <Button onClick={() => {
                        setJobForOtp(job);
                        setShowOtpModal(true);
                      }} className="bg-orange-600 hover:bg-orange-700">
                        Enter OTP to Start
                      </Button>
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
              <Card key={job.id} className="p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-xl font-semibold">{job.customerName}</h3>
                      <Badge className="bg-green-100 text-green-700">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        Completed
                      </Badge>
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
                <div className="flex justify-between items-center p-4 bg-blue-50 rounded-lg">
                  <span className="text-gray-700">March 2026</span>
                  <span className="text-xl font-bold text-blue-600">₹{stats.thisMonthEarnings}</span>
                </div>
                <div className="flex justify-between items-center p-4 bg-purple-50 rounded-lg">
                  <span className="text-gray-700">Average per Job</span>
                  <span className="text-xl font-bold text-purple-600">₹{Math.round(stats.totalEarnings / stats.completedJobs)}</span>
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
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700"
            >
              Verify & Start Work
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
