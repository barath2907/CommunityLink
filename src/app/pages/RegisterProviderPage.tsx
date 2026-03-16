import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router";
import { useEffect } from "react";
import {
  ArrowLeft,
  Upload,
  CheckCircle2,
  AlertCircle,
  User,
  Phone,
  MapPin,
  Briefcase,
  FileText,
  IndianRupee,
  Gift
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Card } from "../components/ui/card";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import { toast } from "sonner";
import { serviceTypes, tamilNaduRegions } from "../data/mockData";
import { createProvider, uploadProviderPhoto } from "../services/api";

export default function RegisterProviderPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const prefilledPhone = location.state?.phone || "";

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Authentication Enforcement
  useEffect(() => {
    if (!prefilledPhone) {
      toast.error("Please verify your phone number first.");
      navigate("/login?role=provider", { replace: true });
    }
  }, [prefilledPhone, navigate]);

  const [formData, setFormData] = useState({
    name: "",
    phone: prefilledPhone,
    email: "",
    service: "",
    region: "",
    city: "",
    address: "",
    experience: "",
    description: "",
    profilePhoto: null as File | null,
    profilePhotoPreview: "",
    aadharCard: null as File | null,
    panCard: null as File | null,
    drivingLicense: null as File | null,
  });

  const [paymentMethod, setPaymentMethod] = useState<"phonepe" | "gpay" | null>(null);

  const updateField = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = (field: string, file: File | null) => {
    if (file && file.size > 5 * 1024 * 1024) {
      toast.error("File size should be less than 5MB");
      return;
    }

    updateField(field, file);

    // Create local preview for profile photo
    if (field === "profilePhoto" && file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        updateField("profilePhotoPreview", reader.result as string);
      };
      reader.readAsDataURL(file);
    } else if (field === "profilePhoto" && !file) {
      updateField("profilePhotoPreview", "");
    }
  };

  const validateStep1 = () => {
    if (!formData.name || !formData.phone || !formData.service || !formData.region || !formData.city || !formData.address) {
      toast.error("Please fill all required fields");
      return false;
    }
    if (!formData.profilePhoto) {
      toast.error("Please upload a profile photo so customers can recognize you");
      return false;
    }
    if (formData.phone.replace("+91", "").length !== 10) {
      toast.error("Please enter valid 10-digit phone number");
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!formData.aadharCard) {
      toast.error("Aadhar card is mandatory for registration");
      return false;
    }

    const isDriverService = formData.service.toLowerCase().includes('driver');
    if (isDriverService && !formData.drivingLicense) {
      toast.error("Driving License is mandatory for Driver roles");
      return false;
    }

    return true;
  };

  const handleNext = () => {
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    setStep(step + 1);
  };

  const handlePayment = async () => {
    if (!paymentMethod) {
      toast.error("Please select a payment method");
      return;
    }

    setLoading(true);

    try {
      const temporaryProviderId = `PROV-${Date.now()}`;

      let finalImageUrl = "https://i.pravatar.cc/150"; // System Fallback
      if (formData.profilePhoto) {
        const uploadedUrl = await uploadProviderPhoto(formData.profilePhoto, temporaryProviderId);
        if (uploadedUrl) {
          finalImageUrl = uploadedUrl;
        } else {
          // If upload fails, fallback to local base64 preview just so we have SOMETHING instead of a broken avatar
          finalImageUrl = formData.profilePhotoPreview;
        }
      }

      // Create provider object matching Supabase snake_case schema
      const newProvider = {
        id: temporaryProviderId,
        name: formData.name,
        phone: formData.phone,
        service: formData.service,
        region: formData.region,
        city: formData.city,
        address: formData.address,
        experience: Number(formData.experience) || 0,
        rating: 5.0, // Default rating for new providers
        completed_jobs: 0,
        trust_score: "red", // 'red' for new providers until verified
        price: 250, // Default base price
        distance: "1.0",
        available: true,
        image_url: finalImageUrl,
        doc_aadhar: !!formData.aadharCard,
        doc_pan: !!formData.panCard,
        doc_driving_license: !!formData.drivingLicense
      };

      await createProvider(newProvider);

      toast.success("Registration successful! Welcome to CommunityLink!");
      navigate("/provider-dashboard");
    } catch (error: any) {
      toast.error(error.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 to-white">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Link to="/role-selection">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2">Register as Service Provider</h1>
          <p className="text-gray-600">Join our platform and start earning today!</p>
        </div>

        {/* Benefits Banner */}
        <Card className="p-6 bg-gradient-to-r from-amber-100 to-pink-100 border-purple-200 mb-8">
          <div className="flex items-start gap-4">
            <Gift className="h-8 w-8 text-amber-500 flex-shrink-0" />
            <div>
              <h3 className="text-xl font-bold mb-2">Special Launch Offer!</h3>
              <ul className="space-y-1 text-sm">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Get 50% cashback on first 10 orders
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Zero commission for first month
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Priority listing in search results
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Free professional training
                </li>
              </ul>
            </div>
          </div>
        </Card>

        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center gap-4">
            <div className={`flex items-center gap-2 ${step >= 1 ? "text-amber-500" : "text-gray-400"}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${step >= 1 ? "bg-amber-500 text-white" : "bg-gray-200"}`}>
                1
              </div>
              <span className="hidden sm:inline">Personal Info</span>
            </div>
            <div className={`w-16 h-0.5 ${step >= 2 ? "bg-amber-500" : "bg-gray-300"}`} />
            <div className={`flex items-center gap-2 ${step >= 2 ? "text-amber-500" : "text-gray-400"}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${step >= 2 ? "bg-amber-500 text-white" : "bg-gray-200"}`}>
                2
              </div>
              <span className="hidden sm:inline">Documents</span>
            </div>
            <div className={`w-16 h-0.5 ${step >= 3 ? "bg-amber-500" : "bg-gray-300"}`} />
            <div className={`flex items-center gap-2 ${step >= 3 ? "text-amber-500" : "text-gray-400"}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${step >= 3 ? "bg-amber-500 text-white" : "bg-gray-200"}`}>
                3
              </div>
              <span className="hidden sm:inline">Payment</span>
            </div>
          </div>
        </div>

        {/* Step 1: Personal Information */}
        {step === 1 && (
          <Card className="p-8">
            <h2 className="text-2xl font-bold mb-6">Personal Information</h2>

            <div className="mb-6 flex flex-col items-center justify-center">
              <div className="relative w-32 h-32 rounded-full border-4 border-dashed border-gray-300 flex items-center justify-center overflow-hidden bg-gray-50 mb-3 group hover:border-amber-400 transition-colors">
                {formData.profilePhotoPreview ? (
                  <img src={formData.profilePhotoPreview} alt="Profile Preview" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-12 h-12 text-gray-400" />
                )}
                <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                  <Upload className="w-6 h-6 text-white mb-1" />
                  <span className="text-white text-xs font-medium">Upload Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload("profilePhoto", e.target.files?.[0] || null)}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                </div>
              </div>
              <p className="text-sm text-gray-500 mt-1">Provider Profile Photo *</p>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="name" className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Full Name *
                </Label>
                <Input
                  id="name"
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  className="mt-1"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="phone" className="flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    Phone Number *
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    maxLength={10}
                    placeholder="10-digit mobile number"
                    value={formData.phone}
                    onChange={(e) => updateField("phone", e.target.value.replace(/\D/g, ""))}
                    className="mt-1 bg-gray-50"
                    disabled={!!prefilledPhone}
                  />
                </div>

                <div>
                  <Label htmlFor="email">Email (Optional)</Label>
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

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="service" className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4" />
                    Service Type *
                  </Label>
                  <Select value={formData.service} onValueChange={(v) => updateField("service", v)}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select service" />
                    </SelectTrigger>
                    <SelectContent>
                      {serviceTypes.map(service => (
                        <SelectItem key={service} value={service}>{service}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="region" className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Service Region *
                  </Label>
                  <Select value={formData.region} onValueChange={(v) => updateField("region", v)}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select region" />
                    </SelectTrigger>
                    <SelectContent>
                      {tamilNaduRegions.map(region => (
                        <SelectItem key={region} value={region}>{region}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="city">City / Region *</Label>
                  <Input
                    id="city"
                    placeholder="Enter your exact city"
                    value={formData.city}
                    onChange={(e) => updateField("city", e.target.value)}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="experience">Years of Experience *</Label>
                  <Input
                    id="experience"
                    type="number"
                    min="0"
                    placeholder="e.g., 5"
                    value={formData.experience}
                    onChange={(e) => updateField("experience", e.target.value)}
                    className="mt-1"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="address">Full Address *</Label>
                <Textarea
                  id="address"
                  placeholder="Enter your complete residential or shop address"
                  value={formData.address}
                  onChange={(e) => updateField("address", e.target.value)}
                  className="mt-1"
                  rows={2}
                />
              </div>

              <div>
                <Label htmlFor="description" className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  About Your Service (Optional)
                </Label>
                <Textarea
                  id="description"
                  placeholder="Describe your expertise and services..."
                  value={formData.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  rows={4}
                  className="mt-1"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <Button onClick={handleNext} className="bg-amber-500 hover:bg-amber-600">
                Next Step
              </Button>
            </div>
          </Card>
        )}

        {/* Step 2: Document Upload */}
        {step === 2 && (
          <Card className="p-8">
            <h2 className="text-2xl font-bold mb-2">Document Verification</h2>
            <p className="text-gray-600 mb-6">
              Upload government-issued documents for verification. All information is kept secure.
            </p>

            <div className="space-y-6">
              {/* Aadhar Card */}
              <div className="border-2 border-dashed rounded-lg p-6">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold flex items-center gap-2">
                      Aadhar Card *
                      <Badge variant="destructive">Required</Badge>
                    </h3>
                    <p className="text-sm text-gray-600">Upload front side of your Aadhar card</p>
                  </div>
                  {formData.aadharCard && (
                    <CheckCircle2 className="h-6 w-6 text-green-600" />
                  )}
                </div>
                <Input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => handleFileUpload("aadharCard", e.target.files?.[0] || null)}
                />
                {formData.aadharCard && (
                  <p className="text-sm text-green-600 mt-2">
                    ✓ {formData.aadharCard.name}
                  </p>
                )}
              </div>

              {/* PAN Card */}
              <div className="border-2 border-dashed rounded-lg p-6">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold flex items-center gap-2">
                      PAN Card
                      <Badge variant="secondary">Optional</Badge>
                    </h3>
                    <p className="text-sm text-gray-600">Upload your PAN card for tax purposes</p>
                  </div>
                  {formData.panCard && (
                    <CheckCircle2 className="h-6 w-6 text-green-600" />
                  )}
                </div>
                <Input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => handleFileUpload("panCard", e.target.files?.[0] || null)}
                />
                {formData.panCard && (
                  <p className="text-sm text-green-600 mt-2">
                    ✓ {formData.panCard.name}
                  </p>
                )}
              </div>

              {/* Driving License */}
              <div className="border-2 border-dashed rounded-lg p-6">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold flex items-center gap-2">
                      Driving License
                      {formData.service.toLowerCase().includes('driver') ? (
                        <Badge variant="destructive">Required</Badge>
                      ) : (
                        <Badge variant="secondary">Optional</Badge>
                      )}
                    </h3>
                    <p className="text-sm text-gray-600">Upload if applicable to your service</p>
                  </div>
                  {formData.drivingLicense && (
                    <CheckCircle2 className="h-6 w-6 text-green-600" />
                  )}
                </div>
                <Input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => handleFileUpload("drivingLicense", e.target.files?.[0] || null)}
                />
                {formData.drivingLicense && (
                  <p className="text-sm text-green-600 mt-2">
                    ✓ {formData.drivingLicense.name}
                  </p>
                )}
              </div>

              <div className="bg-orange-50 p-4 rounded-lg flex gap-3">
                <AlertCircle className="h-5 w-5 text-orange-500 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-blue-900">
                  <p className="font-medium mb-1">Document Security</p>
                  <p>All documents are encrypted and stored securely. They will only be used for verification purposes.</p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex gap-3 justify-between">
              <Button variant="outline" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button onClick={handleNext} className="bg-amber-500 hover:bg-amber-600">
                Continue to Payment
              </Button>
            </div>
          </Card>
        )}

        {/* Step 3: Payment */}
        {step === 3 && (
          <Card className="p-8">
            <h2 className="text-2xl font-bold mb-2">Complete Registration</h2>
            <p className="text-gray-600 mb-6">
              One-time registration fee to verify your account and get started
            </p>

            {/* Fee Details */}
            <div className="bg-gradient-to-r from-amber-50 to-pink-50 rounded-lg p-6 mb-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-lg font-semibold">Registration Fee</span>
                <span className="text-3xl font-bold text-amber-500">₹139</span>
              </div>
              <div className="space-y-2 text-sm text-gray-700">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span>Account verification and approval</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span>Access to customer base across Tamil Nadu</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span>Marketing and promotional support</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span>50% cashback on first 10 orders</span>
                </div>
              </div>
            </div>

            {/* Payment Methods */}
            <div className="space-y-4 mb-6">
              <h3 className="font-semibold">Select Payment Method</h3>

              <button
                onClick={() => setPaymentMethod("phonepe")}
                className={`w-full p-4 border-2 rounded-lg transition-all ${paymentMethod === "phonepe"
                  ? "border-amber-500 bg-amber-50"
                  : "border-gray-200 hover:border-gray-300"
                  }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-amber-500 rounded-lg flex items-center justify-center">
                      <IndianRupee className="h-6 w-6 text-white" />
                    </div>
                    <div className="text-left">
                      <div className="font-semibold">PhonePe</div>
                      <div className="text-sm text-gray-600">Pay using PhonePe UPI</div>
                    </div>
                  </div>
                  {paymentMethod === "phonepe" && (
                    <CheckCircle2 className="h-6 w-6 text-amber-500" />
                  )}
                </div>
              </button>

              <button
                onClick={() => setPaymentMethod("gpay")}
                className={`w-full p-4 border-2 rounded-lg transition-all ${paymentMethod === "gpay"
                  ? "border-orange-500 bg-orange-50"
                  : "border-gray-200 hover:border-gray-300"
                  }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-orange-500 rounded-lg flex items-center justify-center">
                      <IndianRupee className="h-6 w-6 text-white" />
                    </div>
                    <div className="text-left">
                      <div className="font-semibold">Google Pay</div>
                      <div className="text-sm text-gray-600">Pay using Google Pay UPI</div>
                    </div>
                  </div>
                  {paymentMethod === "gpay" && (
                    <CheckCircle2 className="h-6 w-6 text-orange-500" />
                  )}
                </div>
              </button>
            </div>

            {paymentMethod && (
              <div className="bg-gray-50 p-6 rounded-lg mb-6 text-center">
                <div className="mb-4">
                  <p className="font-semibold mb-2">Scan QR Code to Pay ₹139</p>
                  <div className="w-48 h-48 bg-white border-4 border-gray-300 rounded-lg mx-auto flex items-center justify-center">
                    <div className="text-center">
                      <div className="text-6xl mb-2">📱</div>
                      <p className="text-sm text-gray-600">
                        {paymentMethod === "phonepe" ? "PhonePe" : "Google Pay"} QR Code
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mt-4">
                    UPI ID: communitylink@{paymentMethod === "phonepe" ? "ybl" : "paytm"}
                  </p>
                </div>
              </div>
            )}

            <div className="mt-6 flex gap-3 justify-between">
              <Button variant="outline" onClick={() => setStep(2)}>
                Back
              </Button>
              <Button
                onClick={handlePayment}
                disabled={!paymentMethod || loading}
                className="bg-green-600 hover:bg-green-700"
              >
                {loading ? "Processing..." : "I Have Paid ₹139"}
              </Button>
            </div>

            <p className="text-xs text-gray-500 text-center mt-4">
              By completing registration, you agree to our Terms of Service and Privacy Policy
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
