import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router";
import {
  ArrowLeft,
  User,
  Phone,
  MapPin,
  Home,
  Mail
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Card } from "../components/ui/card";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { toast } from "sonner";
import { tamilNaduRegions } from "../data/mockData";
import { createCustomer, getCustomerByPhone } from "../services/api";
import { setUserData } from "../utils/api";

export default function RegisterCustomerPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const prefilledPhone = location.state?.phone || "";

  const [loading, setLoading] = useState(false);

  // Authentication Enforcement
  useEffect(() => {
    if (!prefilledPhone) {
      toast.error("Please verify your phone number first.");
      navigate("/login?role=customer", { replace: true });
    }
  }, [prefilledPhone, navigate]);

  // Form state
  const [formData, setFormData] = useState({
    fullName: "",
    mobileNumber: prefilledPhone, // Keep +91 intact
    address: "",
    cityRegion: "",
    email: "",
  });

  const updateField = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateForm = () => {
    if (!formData.fullName || !formData.mobileNumber || !formData.address || !formData.cityRegion) {
      toast.error("Please fill all required fields");
      return false;
    }
    if (formData.mobileNumber.replace("+91", "").length !== 10) {
      toast.error("Please enter a valid 10-digit mobile number");
      return false;
    }
    return true;
  };

  const handleRegister = async () => {
    if (!validateForm()) return;

    setLoading(true);

    try {
      // Check if customer already exists with this phone number
      const existingCustomer = await getCustomerByPhone(formData.mobileNumber);
      if (existingCustomer) {
        // Already registered — log them in and redirect
        setUserData({ ...existingCustomer, role: 'customer' });
        toast.success("You're already registered! Logging you in.");
        navigate("/customer-dashboard");
        return;
      }

      const newCustomer = {
        id: `CUST-${Date.now()}`,
        full_name: formData.fullName,
        mobile_number: formData.mobileNumber, // Already contains +91
        address: formData.address,
        city_region: formData.cityRegion,
        email: formData.email,
      };

      const createdCustomer = await createCustomer(newCustomer);

      // Log them in via context/local storage equivalent implicitly
      setUserData({
        ...createdCustomer,
        role: 'customer'
      });

      toast.success("Registration successful! Welcome to CommunityLink!");
      navigate("/customer-dashboard");
    } catch (error: any) {
      toast.error(error.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Link to="/login?role=customer">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Login
            </Button>
          </Link>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">New Customer Registration</h1>
          <p className="text-gray-600">Please provide your details to create an account.</p>
        </div>

        <Card className="p-8">
          <div className="space-y-4">
            <div>
              <Label htmlFor="fullName" className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Full Name *
              </Label>
              <Input
                id="fullName"
                placeholder="Enter your full name"
                value={formData.fullName}
                onChange={(e) => updateField("fullName", e.target.value)}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="mobileNumber" className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                Mobile Number *
              </Label>
              <Input
                id="mobileNumber"
                type="tel"
                maxLength={10}
                placeholder="10-digit mobile number"
                value={formData.mobileNumber.replace("+91", "")}
                onChange={(e) => updateField("mobileNumber", `+91${e.target.value.replace(/\D/g, "")}`)}
                className="mt-1 bg-gray-50"
                disabled={!!prefilledPhone} // Disable if passed from login
              />
            </div>

            <div>
              <Label htmlFor="address" className="flex items-center gap-2">
                <Home className="h-4 w-4" />
                Address *
              </Label>
              <Textarea
                id="address"
                placeholder="Enter your full address"
                value={formData.address}
                onChange={(e) => updateField("address", e.target.value)}
                rows={3}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="cityRegion" className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                City / Region *
              </Label>
              <Select value={formData.cityRegion} onValueChange={(v) => updateField("cityRegion", v)}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select your region" />
                </SelectTrigger>
                <SelectContent>
                  {tamilNaduRegions.map(region => (
                    <SelectItem key={region} value={region}>{region}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="email" className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Email (Optional)
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="your.email@example.com"
                value={formData.email}
                onChange={(e) => updateField("email", e.target.value)}
                className="mt-1"
              />
            </div>
          </div>

          <div className="mt-8 flex justify-end">
            <Button
              onClick={handleRegister}
              disabled={loading}
              className="w-full bg-orange-500 hover:bg-orange-600"
            >
              {loading ? "Registering..." : "Complete Registration"}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
