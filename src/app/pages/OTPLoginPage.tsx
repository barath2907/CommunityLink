import { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router";
import { useTranslation } from "react-i18next";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "../components/ui/input-otp";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Shield, Phone, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { api, setUserData } from "../utils/api";
import { getProviderByPhone, getCustomerByPhone, getDonorByPhone, getNGOByPhone, createDonor, createNGO } from "../services/api";

export default function OTPLoginPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const role = searchParams.get("role") || "customer";

  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const sendOTP = async () => {
    if (phone.length !== 10) {
      toast.error("Please enter a valid 10-digit phone number");
      return;
    }

    setLoading(true);
    try {
      const response = await api.sendOTP(`+91${phone}`, role);
      if (response.success) {
        setOtpSent(true);
        if (response.mockMode) {
          toast.success(`OTP Sent! Use mock code: ${response.otp}`, {
            duration: 8000,
          });
          setOtp(response.otp); // Auto-fill for convenience in mock mode
        } else {
          toast.success("OTP sent securely to your phone!");
        }
      }
    } catch (error: any) {
      console.error("Error sending OTP:", error);
      toast.error("Failed to send OTP. Please try again.");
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
      const response = await api.verifyOTP(fullPhone, otp, undefined, role);

      if (response.success) {
        // Check Supabase local state
        if (role === 'provider') {
          const dbProvider = await getProviderByPhone(fullPhone);
          if (!dbProvider) {
            toast.error("No provider found with this number. Please register.");
            navigate("/register-provider", { state: { phone: fullPhone } });
            return;
          }
          setUserData(dbProvider);
        } else if (role === 'customer') {
          const dbCustomer = await getCustomerByPhone(fullPhone);
          if (!dbCustomer) {
            toast.info("No customer found with this number. Please register.");
            navigate("/register-customer", { state: { phone: fullPhone } });
            return;
          }
          setUserData({ ...dbCustomer, role: 'customer' });
        } else if (role === 'foodDonor') {
          const dbDonor = await getDonorByPhone(fullPhone);
          if (!dbDonor) {
            // Auto-register donor with phone
            try {
              const newDonor = await createDonor({
                id: crypto.randomUUID(),
                name: 'Food Donor',
                phone: fullPhone,
                region: 'Chennai',
              });
              setUserData({ ...newDonor, role: 'foodDonor' });
              toast.info('New donor profile created! You can update your details later.');
            } catch {
              // If table doesn't exist yet, fallback to local
              setUserData({ phone: fullPhone, role: 'foodDonor', name: 'Food Donor', region: 'Chennai' });
            }
          } else {
            setUserData({ ...dbDonor, role: 'foodDonor' });
          }
        } else if (role === 'ngo') {
          const dbNGO = await getNGOByPhone(fullPhone);
          if (!dbNGO) {
            try {
              const newNGO = await createNGO({
                id: crypto.randomUUID(),
                name: 'NGO Volunteer',
                phone: fullPhone,
                region: 'Chennai',
              });
              setUserData({ ...newNGO, role: 'ngo' });
              toast.info('New NGO profile created! You can update your details later.');
            } catch {
              setUserData({ phone: fullPhone, role: 'ngo', name: 'NGO Volunteer', region: 'Chennai' });
            }
          } else {
            setUserData({ ...dbNGO, role: 'ngo' });
          }
        } else {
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
    setOtpSent(false);
    setOtp("");
    await sendOTP();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-rose-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-8 shadow-xl">
        <Link to="/role-selection">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t('common.back')}
          </Button>
        </Link>

        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold mb-2">{t('common.welcomeBack')}</h1>
          <p className="text-gray-600">
            {!otpSent ? t('common.enterPhone') : t('common.enterOTP')}
          </p>
        </div>

        {!otpSent ? (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">{t('common.phoneNumber')}</label>
              <div className="flex gap-2">
                <div className="flex items-center bg-gray-100 px-3 rounded-lg border">
                  <Phone className="h-4 w-4 text-gray-600 mr-2" />
                  <span className="text-sm">+91</span>
                </div>
                <Input
                  type="tel"
                  placeholder={t('common.enter10Digit')}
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

            <div id="recaptcha-container"></div>

            <Button
              onClick={sendOTP}
              disabled={loading || phone.length !== 10}
              className="w-full bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600"
            >
              {loading ? t('common.verifying') : t('common.sendSecureOTP')}
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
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
              className="w-full bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600"
            >
              {loading ? t('common.verifying') : t('common.verifyLogin')}
            </Button>

            <div className="text-center">
              <button
                onClick={resendOTP}
                className="text-sm text-orange-500 hover:underline"
              >
                {t('common.resendOTP')}
              </button>
            </div>

            <div className="text-center">
              <button
                onClick={() => {
                  setOtpSent(false);
                  setOtp("");
                }}
                className="text-sm text-gray-600 hover:underline"
              >
                {t('common.changePhone')}
              </button>
            </div>

            {role === "provider" && (
              <div className="text-center pt-4 border-t">
                <p className="text-sm text-gray-600 mb-2">New Provider?</p>
                <Link
                  to="/register-provider"
                  className="text-sm font-medium text-orange-500 hover:text-blue-800 hover:underline"
                >
                  {t('common.registerHere')}
                </Link>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 p-4 bg-orange-50 rounded-lg">
          <p className="text-xs text-gray-600 text-center">
            By continuing, you agree to CommunityLink's Terms of Service and Privacy Policy
          </p>
        </div>
      </Card>
    </div>
  );
}