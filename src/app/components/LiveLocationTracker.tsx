import { useState, useEffect } from "react";
import { MapPin, Navigation } from "lucide-react";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { watchLocation, stopWatchingLocation, Location } from "../utils/location";
import { toast } from "sonner";

interface LiveLocationTrackerProps {
  userName: string;
  userRole: "provider" | "ngo";
  onLocationUpdate?: (location: Location) => void;
}

export default function LiveLocationTracker({ 
  userName, 
  userRole, 
  onLocationUpdate 
}: LiveLocationTrackerProps) {
  const [isTracking, setIsTracking] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<Location | null>(null);
  const [watchId, setWatchId] = useState<number>(-1);
  const [accuracy, setAccuracy] = useState<number>(0);

  useEffect(() => {
    return () => {
      if (watchId !== -1) {
        stopWatchingLocation(watchId);
      }
    };
  }, [watchId]);

  const startTracking = () => {
    const id = watchLocation(
      (location) => {
        setCurrentLocation(location);
        setAccuracy(location.accuracy);
        if (onLocationUpdate) {
          onLocationUpdate(location);
        }
      },
      (error) => {
        toast.error(`Location error: ${error.message}`);
        setIsTracking(false);
      }
    );

    if (id !== -1) {
      setWatchId(id);
      setIsTracking(true);
      toast.success("Live location tracking started");
    }
  };

  const stopTracking = () => {
    if (watchId !== -1) {
      stopWatchingLocation(watchId);
      setWatchId(-1);
    }
    setIsTracking(false);
    setCurrentLocation(null);
    toast.info("Location tracking stopped");
  };

  return (
    <Card className="p-4 bg-gradient-to-br from-orange-50 to-rose-50">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <Navigation className={`h-5 w-5 ${isTracking ? "text-green-600 animate-pulse" : "text-gray-400"}`} />
          <div>
            <h3 className="font-semibold">Live Location Tracking</h3>
            <p className="text-sm text-gray-600">
              {userRole === "provider" ? "Share location during service" : "Share location during pickup"}
            </p>
          </div>
        </div>
        <Badge variant={isTracking ? "default" : "secondary"} className={isTracking ? "bg-green-600" : ""}>
          {isTracking ? "Active" : "Inactive"}
        </Badge>
      </div>

      {isTracking && currentLocation && (
        <div className="bg-white p-3 rounded-lg space-y-2 mb-3">
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="h-4 w-4 text-red-500" />
            <span className="font-medium">Current Position:</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <span className="text-gray-600">Lat:</span> {currentLocation.latitude.toFixed(6)}
            </div>
            <div>
              <span className="text-gray-600">Lng:</span> {currentLocation.longitude.toFixed(6)}
            </div>
          </div>
          <div className="text-sm">
            <span className="text-gray-600">Accuracy:</span> ±{accuracy.toFixed(0)}m
          </div>
          <div className="text-xs text-gray-500 mt-2">
            Customer can see your live location
          </div>
        </div>
      )}

      <div className="flex gap-2">
        {!isTracking ? (
          <button
            onClick={startTracking}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg font-medium transition-colors"
          >
            Start Tracking
          </button>
        ) : (
          <button
            onClick={stopTracking}
            className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-lg font-medium transition-colors"
          >
            Stop Tracking
          </button>
        )}
      </div>
    </Card>
  );
}
