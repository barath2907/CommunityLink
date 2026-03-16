import { useState } from "react";
import { X, Calendar, Clock, MapPin, IndianRupee, Zap, CalendarDays } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import VoiceInput from "./VoiceInput";
import { toast } from "sonner";
import { createBooking } from "../services/api";
import { getUserData } from "../utils/api";

interface Provider {
  id: string;
  name: string;
  service: string;
  price: number;
  imageUrl: string;
}

interface BookingModalProps {
  open: boolean;
  onClose: () => void;
  provider: Provider | null;
  onConfirm?: (provider: Provider, bookingDetails: any) => void;
}

export default function BookingModal({ open, onClose, provider, onConfirm }: BookingModalProps) {
  const [bookingType, setBookingType] = useState<'quick' | 'scheduled'>('quick');
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [address, setAddress] = useState("");
  const [problemDescription, setProblemDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!provider) return null;

  const basePrice = provider.price;
  const platformFee = Math.round(basePrice * 0.05);
  const totalPrice = basePrice + platformFee;

  const handleBooking = async () => {
    if ((bookingType === 'scheduled' && (!date || !time)) || !address || !problemDescription) {
      toast.error("Please fill all required fields");
      return;
    }

    const customer = getUserData();
    if (!customer) {
      toast.error("Please login to book a service");
      return;
    }

    setIsSubmitting(true);
    try {
      let lat = 13.0827;
      let lng = 80.2707;

      try {
        const pos: any = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        });
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      } catch (err) {
        console.warn("Using default location because:", err);
      }

      const customerId = customer.id || customer.mobile_number || customer.phone || 'GUEST';
      
      console.log("[BookingModal] Creating booking for customer:", customerId, "OTP generation imminent...");

      const dbBooking = await createBooking({
        customer_id: customerId,
        customer_name: customer.name || 'Customer',
        provider_id: provider.id,
        provider_name: provider.name,
        service: provider.service,
        booking_type: bookingType,
        date: bookingType === 'quick' ? new Date().toISOString().split('T')[0] : date,
        time: bookingType === 'quick' ? new Date().toLocaleTimeString() : time,
        address,
        problem_description: problemDescription,
        total_price: totalPrice,
        customer_location_lat: lat,
        customer_location_lng: lng,
      });

      toast.success("Booking confirmed! Provider will contact you soon.");
      // Notify CustomerDashboard to immediately show "Pending" status
      window.dispatchEvent(new CustomEvent('booking_created', { detail: dbBooking }));
      if (onConfirm && provider) {
        onConfirm(provider, { ...dbBooking, details: { totalPrice, address, bookingType } });
      }
      onClose();
    } catch (e: any) {
       toast.error("Failed to create booking");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Book Service</DialogTitle>
        </DialogHeader>

        {/* Provider Info */}
        <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
          <img
            src={provider.imageUrl}
            alt={provider.name}
            className="w-16 h-16 rounded-full object-cover"
          />
          <div>
            <h3 className="font-semibold">{provider.name}</h3>
            <p className="text-sm text-gray-600">{provider.service}</p>
          </div>
        </div>

        {/* Booking Type Selection */}
        <div className="grid grid-cols-2 gap-4">
            <div 
              onClick={() => setBookingType('quick')}
              className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${bookingType === 'quick' ? 'border-rose-500 bg-rose-50/50' : 'border-gray-200 hover:border-indigo-200'}`}
            >
              <div className="flex items-center gap-2 mb-2">
                <div className={`p-2 rounded-lg ${bookingType === 'quick' ? 'bg-rose-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
                   <Zap className="h-5 w-5" />
                </div>
                <h4 className="font-bold text-gray-900">Quick Work</h4>
              </div>
              <p className="text-sm text-gray-600">Need it fixed ASAP. Provider tracks location instantly.</p>
            </div>

            <div 
              onClick={() => setBookingType('scheduled')}
              className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${bookingType === 'scheduled' ? 'border-orange-500 bg-orange-50/50' : 'border-gray-200 hover:border-orange-200'}`}
            >
              <div className="flex items-center gap-2 mb-2">
                <div className={`p-2 rounded-lg ${bookingType === 'scheduled' ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
                   <CalendarDays className="h-5 w-5" />
                </div>
                <h4 className="font-bold text-gray-900">Scheduled</h4>
              </div>
              <p className="text-sm text-gray-600">Book for a later date and time. Track status updates.</p>
            </div>
        </div>

        <div className="space-y-4">
          {/* Conditionally Show Date & Time */}
          {bookingType === 'scheduled' && (
            <div className="grid grid-cols-2 gap-4">
                {/* Date */}
                <div>
                  <Label htmlFor="date" className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Service Date
                  </Label>
                  <Input
                    id="date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className="mt-1"
                  />
                </div>

                {/* Time */}
                <div>
                  <Label htmlFor="time" className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Preferred Time
                  </Label>
                  <Input
                    id="time"
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="mt-1"
                  />
                </div>
            </div>
          )}

          {/* Address */}
          <div>
            <Label htmlFor="address" className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Service Address
            </Label>
            <Textarea
              id="address"
              placeholder="Enter your complete address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows={3}
              className="mt-1"
            />
          </div>

          {/* Problem Description with Voice Input */}
          <div>
            <Label htmlFor="problem" className="flex items-center gap-2 mb-1">
              Problem Description
            </Label>
            <div className="flex gap-2">
              <Textarea
                id="problem"
                placeholder="Describe your problem in detail (voice input available)"
                value={problemDescription}
                onChange={(e) => setProblemDescription(e.target.value)}
                rows={4}
                className="flex-1"
              />
              <VoiceInput
                onTranscript={(text) => setProblemDescription(prev => prev + " " + text)}
                language="ta-IN"
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Click the mic icon to use voice input in Tamil or English
            </p>
          </div>

          {/* Price Breakdown */}
          <div className="bg-orange-50 rounded-lg p-4 space-y-2">
            <h4 className="font-semibold flex items-center gap-2">
              <IndianRupee className="h-4 w-4" />
              Price Breakdown
            </h4>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Base Service Charge</span>
                <span className="font-medium">₹{basePrice}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Platform Fee (5%)</span>
                <span className="font-medium">₹{platformFee}</span>
              </div>
              <div className="border-t pt-2 flex justify-between text-lg font-bold">
                <span>Total Amount</span>
                <span className="text-orange-500">₹{totalPrice}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <Button variant="outline" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button
            onClick={handleBooking}
            disabled={isSubmitting}
            className="flex-1 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600"
          >
            {isSubmitting ? "Processing..." : "Confirm Booking"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
