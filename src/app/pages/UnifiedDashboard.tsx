import { Link } from "react-router";
import {
  User,
  Wrench,
  Utensils,
  Heart,
  ArrowRight,
  MapPin,
  Phone,
  Mail,
  Calendar,
  TrendingUp,
  Award,
  Star,
  LogOut
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { useState, useEffect } from "react";
import { getUserData } from "../utils/api";
import Logo from "../components/Logo";
import BloodDonationAlerts from "../components/BloodDonationAlerts";

export default function UnifiedDashboard() {
  const [user, setUser] = useState({
    name: "User",
    phone: "",
    email: "Not provided",
    region: "Unknown",
    joinedDate: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    roles: ["customer"]
  });

  useEffect(() => {
    const userData = getUserData();
    if (userData) {
      setUser({
        name: userData.full_name || userData.name || "User",
        phone: userData.mobile_number || userData.phone || "",
        email: userData.email || "Not provided",
        region: userData.city_region || userData.region || "Unknown",
        joinedDate: userData.created_at ? new Date(userData.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : "Recently",
        roles: [userData.role || "customer"]
      });
    }
  }, []);

  const customerStats = {
    totalBookings: 12,
    activeBookings: 2,
    completedBookings: 10,
    totalSpent: 4250
  };

  const providerStats = {
    totalEarnings: 15240,
    completedJobs: 47,
    rating: 4.8,
    activeJobs: 2
  };

  const recentActivity = [
    {
      id: 1,
      type: "booking",
      title: "Booked Electrician Service",
      description: "Raja Pandian - Tomorrow at 2:00 PM",
      date: "2026-03-08",
      icon: Wrench,
      color: "text-orange-500"
    },
    {
      id: 2,
      type: "job",
      title: "Completed Plumbing Job",
      description: "Earned ₹400 - Rating: 5/5",
      date: "2026-03-07",
      icon: Award,
      color: "text-green-600"
    },
    {
      id: 3,
      type: "booking",
      title: "Service Completed",
      description: "Painter service at T Nagar",
      date: "2026-03-06",
      icon: Wrench,
      color: "text-amber-500"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <BloodDonationAlerts />
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Logo />
            <Link to="/">
              <Button variant="ghost" size="sm">
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Profile Section */}
        <Card className="p-8 mb-8 bg-gradient-to-br from-orange-50 to-rose-50">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="w-24 h-24 bg-gradient-to-br from-orange-500 to-rose-500 rounded-full flex items-center justify-center text-white text-3xl font-bold flex-shrink-0">
              {user.name.charAt(0)}
            </div>
            <div className="flex-1">
              <h1 className="text-3xl font-bold mb-2">{user.name}</h1>
              <div className="flex flex-wrap gap-2 mb-4">
                {user.roles.includes("customer") && (
                  <Badge className="bg-orange-500">Customer</Badge>
                )}
                {user.roles.includes("provider") && (
                  <Badge className="bg-amber-500">Service Provider</Badge>
                )}
              </div>
              <div className="grid md:grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2 text-gray-700">
                  <Phone className="h-4 w-4" />
                  <span>{user.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <Mail className="h-4 w-4" />
                  <span>{user.email}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <MapPin className="h-4 w-4" />
                  <span>{user.region}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <Calendar className="h-4 w-4" />
                  <span>Joined {user.joinedDate}</span>
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Button variant="outline">Edit Profile</Button>
              <Button variant="outline">Settings</Button>
            </div>
          </div>
        </Card>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Link to="/customer-dashboard" className="group">
            <Card className="p-6 hover:shadow-lg transition-all cursor-pointer">
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-3 group-hover:bg-orange-500 transition-colors">
                <Wrench className="h-6 w-6 text-orange-500 group-hover:text-white" />
              </div>
              <h3 className="font-semibold mb-1">Book Service</h3>
              <p className="text-sm text-gray-600">Find local providers</p>
            </Card>
          </Link>

          <Link to="/provider-dashboard" className="group">
            <Card className="p-6 hover:shadow-lg transition-all cursor-pointer">
              <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center mb-3 group-hover:bg-amber-500 transition-colors">
                <User className="h-6 w-6 text-amber-500 group-hover:text-white" />
              </div>
              <h3 className="font-semibold mb-1">My Jobs</h3>
              <p className="text-sm text-gray-600">Manage your work</p>
            </Card>
          </Link>

          <Link to="/food-donor-dashboard" className="group">
            <Card className="p-6 hover:shadow-lg transition-all cursor-pointer">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-3 group-hover:bg-green-600 transition-colors">
                <Utensils className="h-6 w-6 text-green-600 group-hover:text-white" />
              </div>
              <h3 className="font-semibold mb-1">Donate Food</h3>
              <p className="text-sm text-gray-600">Help the community</p>
            </Card>
          </Link>

          <Link to="/ngo-dashboard" className="group">
            <Card className="p-6 hover:shadow-lg transition-all cursor-pointer">
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-3 group-hover:bg-orange-600 transition-colors">
                <Heart className="h-6 w-6 text-orange-600 group-hover:text-white" />
              </div>
              <h3 className="font-semibold mb-1">Find Food</h3>
              <p className="text-sm text-gray-600">Collect donations</p>
            </Card>
          </Link>
        </div>

        {/* Stats & Activity */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full md:w-auto md:inline-grid grid-cols-3">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="customer">As Customer</TabsTrigger>
            <TabsTrigger value="provider">As Provider</TabsTrigger>
          </TabsList>

          {/* Overview */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Recent Activity */}
              <Card className="p-6">
                <h2 className="text-xl font-semibold mb-4">Recent Activity</h2>
                <div className="space-y-4">
                  {recentActivity.map((activity) => {
                    const Icon = activity.icon;
                    return (
                      <div key={activity.id} className="flex gap-4 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                        <div className={`w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0`}>
                          <Icon className={`h-5 w-5 ${activity.color}`} />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-sm">{activity.title}</h4>
                          <p className="text-xs text-gray-600">{activity.description}</p>
                          <p className="text-xs text-gray-500 mt-1">{activity.date}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>

              {/* Combined Stats */}
              <Card className="p-6">
                <h2 className="text-xl font-semibold mb-4">Your Impact</h2>
                <div className="space-y-4">
                  <div className="p-4 bg-orange-50 rounded-lg">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-gray-700">Services Booked</span>
                      <TrendingUp className="h-4 w-4 text-orange-500" />
                    </div>
                    <div className="text-2xl font-bold text-orange-500">{customerStats.totalBookings}</div>
                  </div>
                  <div className="p-4 bg-amber-50 rounded-lg">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-gray-700">Jobs Completed</span>
                      <Award className="h-4 w-4 text-amber-500" />
                    </div>
                    <div className="text-2xl font-bold text-amber-500">{providerStats.completedJobs}</div>
                  </div>
                  <div className="p-4 bg-green-50 rounded-lg">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-gray-700">Total Earnings</span>
                      <Star className="h-4 w-4 text-green-600" />
                    </div>
                    <div className="text-2xl font-bold text-green-600">₹{providerStats.totalEarnings}</div>
                  </div>
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* Customer Stats */}
          <TabsContent value="customer">
            <div className="grid md:grid-cols-4 gap-6">
              <Card className="p-6">
                <div className="text-sm text-gray-600 mb-2">Total Bookings</div>
                <div className="text-3xl font-bold text-orange-500">{customerStats.totalBookings}</div>
              </Card>
              <Card className="p-6">
                <div className="text-sm text-gray-600 mb-2">Active</div>
                <div className="text-3xl font-bold text-orange-600">{customerStats.activeBookings}</div>
              </Card>
              <Card className="p-6">
                <div className="text-sm text-gray-600 mb-2">Completed</div>
                <div className="text-3xl font-bold text-green-600">{customerStats.completedBookings}</div>
              </Card>
              <Card className="p-6">
                <div className="text-sm text-gray-600 mb-2">Total Spent</div>
                <div className="text-3xl font-bold text-amber-500">₹{customerStats.totalSpent}</div>
              </Card>
            </div>

            <Card className="p-6 mt-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold mb-1">Need a Service?</h3>
                  <p className="text-sm text-gray-600">Book trusted local providers</p>
                </div>
                <Link to="/customer-dashboard">
                  <Button className="bg-orange-500 hover:bg-orange-600">
                    Book Now
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </Card>
          </TabsContent>

          {/* Provider Stats */}
          <TabsContent value="provider">
            <div className="grid md:grid-cols-4 gap-6">
              <Card className="p-6">
                <div className="text-sm text-gray-600 mb-2">Total Earnings</div>
                <div className="text-3xl font-bold text-green-600">₹{providerStats.totalEarnings}</div>
              </Card>
              <Card className="p-6">
                <div className="text-sm text-gray-600 mb-2">Completed Jobs</div>
                <div className="text-3xl font-bold text-amber-500">{providerStats.completedJobs}</div>
              </Card>
              <Card className="p-6">
                <div className="text-sm text-gray-600 mb-2">Active Jobs</div>
                <div className="text-3xl font-bold text-orange-600">{providerStats.activeJobs}</div>
              </Card>
              <Card className="p-6">
                <div className="text-sm text-gray-600 mb-2">Rating</div>
                <div className="text-3xl font-bold text-yellow-600 flex items-center gap-1">
                  {providerStats.rating}
                  <Star className="h-6 w-6 fill-yellow-500 text-yellow-500" />
                </div>
              </Card>
            </div>

            <Card className="p-6 mt-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold mb-1">Manage Your Work</h3>
                  <p className="text-sm text-gray-600">View and complete your jobs</p>
                </div>
                <Link to="/provider-dashboard">
                  <Button className="bg-amber-500 hover:bg-amber-600">
                    Go to Dashboard
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
