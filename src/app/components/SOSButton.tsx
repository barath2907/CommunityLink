import { useState, useRef, useEffect } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { Button } from "./ui/button";
import { toast } from "sonner";
import { createEmergencyAlert } from "../services/api";

interface SOSButtonProps {
  userId: string;
  userName: string;
  userRole: string;
  region: string;
}

export default function SOSButton({ userId, userName, userRole, region }: SOSButtonProps) {
  const [isHolding, setIsHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const HOLD_DURATION = 2000; // 2 seconds

  const startHold = () => {
    if (isSubmitting) return;
    setIsHolding(true);
    setProgress(0);
    const startTime = Date.now();
    
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const newProgress = Math.min((elapsed / HOLD_DURATION) * 100, 100);
      setProgress(newProgress);
      
      if (elapsed >= HOLD_DURATION) {
        clearInterval(timerRef.current!);
        triggerSOS();
      }
    }, 50);
  };

  const stopHold = () => {
    if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
    }
    setIsHolding(false);
    setProgress(0);
  };

  const triggerSOS = async () => {
    setIsSubmitting(true);
    setIsHolding(false);
    
    try {
      // Get current position
      let lat = 0;
      let lng = 0;
      try {
        const pos: any = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
        });
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      } catch (err) {
        console.warn("SOS: Could not get location", err);
      }

      await createEmergencyAlert({
        user_id: userId,
        user_name: userName,
        user_role: userRole,
        region: region,
        location_lat: lat,
        location_lng: lng,
        status: 'active'
      });

      toast.error("🚨 EMERGENCY ALERT BROADCASTED!", {
        duration: 8000,
        description: "Nearby users and authorities are being notified."
      });
    } catch (error) {
      toast.error("Failed to send SOS. Please try calling emergency services.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative flex flex-col items-center gap-2">
      <div 
        className="relative group cursor-pointer"
        onMouseDown={startHold}
        onMouseUp={stopHold}
        onMouseLeave={stopHold}
        onTouchStart={startHold}
        onTouchEnd={stopHold}
      >
        {/* Progress Ring */}
        <svg className="w-20 h-20 -rotate-90">
          <circle
            cx="40"
            cy="40"
            r="36"
            stroke="currentColor"
            strokeWidth="4"
            fill="transparent"
            className="text-gray-200"
          />
          <circle
            cx="40"
            cy="40"
            r="36"
            stroke="currentColor"
            strokeWidth="4"
            fill="transparent"
            strokeDasharray={226}
            strokeDashoffset={226 - (226 * progress) / 100}
            className="text-red-500 transition-all duration-75"
          />
        </svg>

        <Button
          variant="destructive"
          className={`absolute inset-2 rounded-full w-16 h-16 shadow-lg shadow-red-500/50 flex flex-col items-center justify-center gap-0.5 transition-transform active:scale-95 ${isHolding ? 'scale-110' : ''}`}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <>
              <AlertCircle className="h-6 w-6" />
              <span className="text-[10px] font-black leading-none">SOS</span>
            </>
          )}
        </Button>
      </div>
      <p className="text-[10px] font-bold text-red-600 uppercase tracking-widest animate-pulse">
        {isHolding ? "HOLDING..." : "Hold to Alert"}
      </p>
    </div>
  );
}
