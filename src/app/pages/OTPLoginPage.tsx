import { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "../components/ui/input-otp";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Shield, Phone, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { api, setUserData } from "../utils/api";
import { getProviderByPhone } from "../services/api";

export default function OTPLoginPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const role = searchParams.get("role") || "customer";
  
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mockOTP, setMockOTP] = useState("");

  const sendOTP = async () => {
    if (phone.length !== 10) {
      toast.error("Please enter a valid 10-digit phone number");
      return;
    }
    
    setLoading(true);
    try {
      const fullPhone = `+91${phone}`;
      const response = await api.sendOTP(fullPhone, role);
      
      setOtpSent(true);
      
      // If in mock mode, show the OTP
      if (response.otp) {
        setMockOTP(response.otp);
        toast.success(`${response.message}`, { duration: 10000 });
        
        // Show helpful info about mock mode
        if (response.mockMode) {
          setTimeout(() => {
            toast.info("📱 App is in mock mode. In production, OTP will be sent via SMS.", { duration: 6000 });
          }, 500);
        }
      } else {
        toast.success("OTP sent to your phone!");
      }
    } catch (error: any) {
      console.error("Error sending OTP:", error);
      
      // This shouldn't happen anymore due to frontend fallback, but just in case
      toast.error("Using mock mode - OTP will appear above");
      
      // Force frontend fallback
      const mockOTP = Math.floor(100000 + Math.random() * 900000).toString();
      setMockOTP(mockOTP);
      setOtpSent(true);
      toast.success(`Mock OTP: ${mockOTP}`, { duration: 10000 });
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    if (otp.length !== 6) {
      toast.error("Please enter the 6-digit OTP");
      return;
    }

    setLoading(true);
    try {
      const fullPhone = `+91${phone}`;
      const response = await api.verifyOTP(fullPhone, otp);
      
      if (response.success) {
        if (role === 'provider') {
          const dbProvider = await getProviderByPhone(fullPhone);
          if (!dbProvider) {
            toast.error("No provider found with this number. Please register.");
            navigate("/register-provider");
            return;
          }
          // Save the provider details in local storage
          setUserData(dbProvider);
        } else {
          // Fallback for non-providers (or update later)
          setUserData(response.user || { phone: fullPhone, role });
        }

        toast.success("Login successful!");
        
        // Navigate based on role
        const routes: Record<string, string> = {
          customer: "/customer-dashboard",
          provider: "/provider-dashboard",
          foodDonor: "/food-donor-dashboard",
          ngo: "/ngo-dashboard"
        };
        
        navigate(routes[role] || "/dashboard");
      }
    } catch (error: any) {
      console.error("Error verifying OTP:", error);
      toast.error(error.message || "Invalid OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const resendOTP = async () => {
    try {
      const fullPhone = `+91${phone}`;
      const response = await api.sendOTP(fullPhone, role);
      
      if (response.otp) {
        setMockOTP(response.otp);
        toast.success(`${response.message}`, { duration: 10000 });
      } else {
        toast.success("OTP resent successfully!");
      }
    } catch (error: any) {
      console.error("Error resending OTP:", error);
      toast.error(error.message || "Failed to resend OTP. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-8 shadow-xl">
        <Link to="/role-selection">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </Link>

        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold mb-2">Welcome Back!</h1>
          <p className="text-gray-600">
            {!otpSent ? "Enter your phone number to continue" : "Enter the OTP sent to your phone"}
          </p>
        </div>

        {!otpSent ? (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Phone Number</label>
              <div className="flex gap-2">
                <div className="flex items-center bg-gray-100 px-3 rounded-lg border">
                  <Phone className="h-4 w-4 text-gray-600 mr-2" />
                  <span className="text-sm">+91</span>
                </div>
                <Input
                  type="tel"
                  placeholder="Enter 10-digit number"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  className="flex-1"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && phone.length === 10) {
                      sendOTP();
                    }
                  }}
                />
              </div>
            </div>

            <Button
              onClick={sendOTP}
              disabled={loading || phone.length !== 10}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
            >
              {loading ? "Sending..." : "Send OTP"}
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {mockOTP && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-xs text-amber-800 text-center">
                  <strong>Development Mode:</strong> Your OTP is <strong className="text-lg">{mockOTP}</strong>
                </p>
              </div>
            )}
            
            <div>
              <label className="block text-sm font-medium mb-2 text-center">
                Enter 6-Digit OTP
              </label>
              <div className="flex justify-center">
                <InputOTP maxLength={6} value={otp} onChange={setOtp}>
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>
            </div>

            <Button
              onClick={verifyOTP}
              disabled={loading || otp.length !== 6}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
            >
              {loading ? "Verifying..." : "Verify & Login"}
            </Button>

            <div className="text-center">
              <button
                onClick={resendOTP}
                className="text-sm text-blue-600 hover:underline"
              >
                Didn't receive OTP? Resend
              </button>
            </div>

            <div className="text-center">
              <button
                onClick={() => {
                  setOtpSent(false);
                  setOtp("");
                  setMockOTP("");
                }}
                className="text-sm text-gray-600 hover:underline"
              >
                Change phone number
              </button>
            </div>
          </div>
        )}

        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <p className="text-xs text-gray-600 text-center">
            By continuing, you agree to CommunityLink's Terms of Service and Privacy Policy
          </p>
        </div>
      </Card>
    </div>
  );
}