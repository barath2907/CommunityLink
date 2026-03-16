import { useState, useEffect } from "react";
import { ArrowLeft, CheckCircle2, Circle, Clock, MapPin, Package, Phone, Calendar as CalendarIcon, ShieldCheck, Zap } from "lucide-react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";

interface FlipkartTrackingViewProps {
  booking: any;
  onClose: () => void;
}

export default function FlipkartTrackingView({ booking, onClose }: FlipkartTrackingViewProps) {
  const [currentStep, setCurrentStep] = useState(0);

  // Map db status to timeline step
  useEffect(() => {
    const status = booking?.status || 'pending';
    if (status === 'pending') setCurrentStep(0);
    else if (status === 'accepted') setCurrentStep(1);
    else if (status === 'arriving') setCurrentStep(2);
    else if (status === 'in_progress') setCurrentStep(3);
    else if (status === 'completed') setCurrentStep(4);
  }, [booking]);

  const steps = [
    { title: "Booking Received", desc: "Waiting for provider to confirm" },
    { title: "Booking Accepted", desc: "Work assigned, provider will contact you early." },
    { title: "Provider Arriving", desc: "Provider is on the way to your location" },
    { title: "Work Started!", desc: "Service is currently being provided by the professional" },
    { title: "Completed", desc: "Service finished successfully" }
  ];

  const formattedDate = booking?.date ? new Date(booking.date).toLocaleDateString('en-IN', { weekday: 'long', month: 'short', day: 'numeric' }) : "Scheduled Date";

  return (
    <div className="min-h-[calc(100vh-73px)] bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-orange-500 text-white px-4 py-4 flex items-center gap-4 sticky top-0 z-10 shadow-md">
        <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full hover:bg-white/20 text-white">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h2 className="font-bold text-lg">Track Service</h2>
          <p className="text-orange-100 text-xs">Booking ID #{booking?.id || "BK-0000"}</p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">

        {/* OTP Safety Box */}
        {(currentStep > 0 && currentStep < 3) && (
          <Card className="p-5 border-l-4 border-l-yellow-500 bg-gradient-to-r from-yellow-50 to-white">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-yellow-100 rounded-full text-yellow-600">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-gray-900 flex items-center gap-2">
                  Safety Verification OTP
                </h3>
                <p className="text-sm text-gray-600 mb-2 mt-1">
                  Do not share this OTP until the provider arrives at your location.
                </p>
                <div className="text-3xl font-mono font-bold tracking-[0.2em] text-gray-900 bg-white inline-block px-4 py-2 rounded border border-gray-200 shadow-sm mt-1">
                  {booking?.otp || "----"}
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Service Type Info */}
        <Card className={`p-4 border shadow-sm ${booking?.booking_type === 'quick' ? 'border-rose-100' : 'border-orange-100'}`}>
          <div className="flex justify-between items-center pb-3 border-b border-gray-100">
            <div className={`flex items-center gap-2 font-semibold ${booking?.booking_type === 'quick' ? 'text-rose-600' : 'text-orange-600'}`}>
              {booking?.booking_type === 'quick' ? <Zap className="h-4 w-4" /> : <CalendarIcon className="h-4 w-4" />}
              {booking?.booking_type === 'quick' ? 'Quick Service' : 'Scheduled Service'}
            </div>
            <Badge className={booking?.booking_type === 'quick' ? 'bg-rose-50 text-rose-600 border-rose-200' : 'bg-orange-50 text-orange-600 border-orange-200'}>
              {booking?.booking_type === 'quick' ? 'Direct Booking' : `${formattedDate} at ${booking?.time || "10:00 AM"}`}
            </Badge>
          </div>

          <div className="flex items-center gap-4 mt-4">
            <div className="relative">
              <img
                src={booking?.provider?.imageUrl || booking?.provider_imageUrl || "https://i.pravatar.cc/150?u=a042581f4e29026704d"}
                alt="Provider"
                className="w-14 h-14 rounded-full border-2 border-green-500 object-cover"
              />
              {(booking?.provider?.imageUrl?.includes('verification_photos') || booking?.provider_imageUrl?.includes('verification_photos')) && (
                <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 shadow-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-600 fill-green-100" />
                </div>
              )}
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                {booking?.provider?.name || booking?.provider_name || "Provider"}
              </h3>
              <p className="text-sm text-gray-500">{booking?.service || booking?.provider?.service || "Service"}</p>
            </div>
            <a href={`tel:${booking?.provider?.phone || '+919876543210'}`}>
              <Button size="icon" variant="outline" className="rounded-full shadow-sm text-orange-500 border-orange-200 bg-orange-50 flex-shrink-0">
                <Phone className="h-4 w-4" />
              </Button>
            </a>
          </div>
        </Card>

        {/* Vertical Tracking Timeline */}
        <Card className="p-6 shadow-sm">
          <h3 className="font-bold text-gray-900 mb-6 flex items-center gap-2">
            <Package className="h-5 w-5 text-gray-500" /> Service Status
          </h3>

          <div className="space-y-6 relative pl-3">
            {/* Connecting line */}
            <div className="absolute top-2 left-[21px] bottom-6 w-0.5 bg-gray-200 z-0"></div>

            {steps.map((step, idx) => {
              const isCompleted = currentStep > idx;
              const isCurrent = currentStep === idx;

              return (
                <div key={idx} className="flex gap-4 relative z-10">
                  <div className="flex-shrink-0 mt-1">
                    {isCompleted ? (
                      <CheckCircle2 className="h-6 w-6 text-green-500 fill-green-50" />
                    ) : isCurrent ? (
                      <div className="h-6 w-6 rounded-full bg-orange-100 flex items-center justify-center border-2 border-orange-500">
                        <div className="h-2 w-2 rounded-full bg-orange-500 animate-pulse"></div>
                      </div>
                    ) : (
                      <Circle className="h-6 w-6 text-gray-300 fill-white" />
                    )}
                  </div>
                  <div>
                    <h4 className={`font-semibold ${isCompleted || isCurrent ? 'text-gray-900' : 'text-gray-400'}`}>
                      {step.title}
                    </h4>
                    <p className={`text-sm mt-0.5 ${isCurrent ? 'text-orange-500 font-medium' : 'text-gray-500'}`}>
                      {step.desc}
                    </p>
                    {isCurrent && idx === 2 && (
                      <div className="mt-2 text-xs bg-yellow-50 text-yellow-800 p-2 rounded inline-block border border-yellow-100">
                        Don't forget to share OTP: <strong className="font-mono text-sm">{booking?.otp}</strong>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Details Card */}
        <Card className="overflow-hidden shadow-sm">
          <div className="bg-gray-50 px-4 py-3 border-b flex items-center justify-between">
            <h3 className="font-semibold text-gray-700">Booking Details</h3>
            <span className="font-bold text-gray-900">₹{booking?.total_price || booking?.details?.totalPrice || "0"}</span>
          </div>
          <div className="p-4 space-y-3 pb-6">
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 text-gray-400 mt-0.5" />
              <p className="text-sm text-gray-700">{booking?.address || booking?.details?.address || "Address not provided"}</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
