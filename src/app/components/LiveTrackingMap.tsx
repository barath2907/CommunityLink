import { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, AlertCircle } from 'lucide-react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { toast } from 'sonner';
import { initGoogleMaps, createMap, createMarker, getCurrentLocation, watchLocation, clearLocationWatch } from '../utils/maps';

interface LiveTrackingMapProps {
  providerLocation?: { lat: number; lng: number };
  customerLocation?: { lat: number; lng: number };
  onLocationUpdate?: (lat: number, lng: number) => void;
  isProvider?: boolean;
  bookingId?: string;
  height?: string;
}

export default function LiveTrackingMap({
  providerLocation,
  customerLocation,
  onLocationUpdate,
  isProvider = false,
  bookingId,
  height = '400px'
}: LiveTrackingMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [providerMarker, setProviderMarker] = useState<google.maps.Marker | null>(null);
  const [customerMarker, setCustomerMarker] = useState<google.maps.Marker | null>(null);
  const [tracking, setTracking] = useState(false);
  const [watchId, setWatchId] = useState<number | null>(null);
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Initialize map
  useEffect(() => {
    const initMap = async () => {
      if (!mapRef.current) return;

      try {
        // Get Google Maps API key from environment
        const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
        
        if (!apiKey) {
          setError('Google Maps API key not configured. Please add VITE_GOOGLE_MAPS_API_KEY to your environment variables.');
          setLoading(false);
          return;
        }

        await initGoogleMaps(apiKey);

        // Default center (Chennai)
        const defaultCenter = { lat: 13.0827, lng: 80.2707 };
        
        const mapInstance = createMap(mapRef.current, {
          center: defaultCenter,
          zoom: 14,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        });

        setMap(mapInstance);
        setLoading(false);
      } catch (err: any) {
        console.error('Error initializing map:', err);
        setError('Failed to load Google Maps. Using mock location view.');
        setLoading(false);
      }
    };

    initMap();
  }, []);

  // Update provider marker
  useEffect(() => {
    if (!map || !providerLocation) return;

    if (providerMarker) {
      providerMarker.setPosition(providerLocation);
    } else {
      const marker = createMarker(map, {
        position: providerLocation,
        title: 'Provider Location',
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 10,
          fillColor: '#4F46E5',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
        },
      });
      setProviderMarker(marker);
    }

    // Center map on provider
    map.setCenter(providerLocation);
  }, [map, providerLocation]);

  // Update customer marker
  useEffect(() => {
    if (!map || !customerLocation) return;

    if (customerMarker) {
      customerMarker.setPosition(customerLocation);
    } else {
      const marker = createMarker(map, {
        position: customerLocation,
        title: 'Your Location',
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: '#10B981',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
        },
      });
      setCustomerMarker(marker);
    }

    // Fit bounds to show both markers
    if (providerLocation && customerLocation) {
      const bounds = new google.maps.LatLngBounds();
      bounds.extend(providerLocation);
      bounds.extend(customerLocation);
      map.fitBounds(bounds);
    }
  }, [map, customerLocation, providerLocation]);

  // Start live tracking (for providers)
  const startTracking = async () => {
    if (!map) return;

    try {
      // Get current location first
      const position = await getCurrentLocation();
      const currentPos = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };

      setCurrentLocation(currentPos);
      map.setCenter(currentPos);

      // Notify parent component
      if (onLocationUpdate) {
        onLocationUpdate(currentPos.lat, currentPos.lng);
      }

      // Start watching location
      const id = watchLocation(
        (position) => {
          const newPos = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setCurrentLocation(newPos);
          
          if (onLocationUpdate) {
            onLocationUpdate(newPos.lat, newPos.lng);
          }
        },
        (error) => {
          console.error('Location watch error:', error);
          toast.error('Failed to track location. Please enable location services.');
          stopTracking();
        }
      );

      setWatchId(id);
      setTracking(true);
      toast.success('Live tracking started');
    } catch (err: any) {
      console.error('Error starting tracking:', err);
      toast.error('Failed to access location. Please enable location services.');
    }
  };

  // Stop live tracking
  const stopTracking = () => {
    if (watchId !== null) {
      clearLocationWatch(watchId);
      setWatchId(null);
    }
    setTracking(false);
    toast.info('Live tracking stopped');
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (watchId !== null) {
        clearLocationWatch(watchId);
      }
    };
  }, [watchId]);

  if (error) {
    return (
      <Card className="p-6" style={{ height }}>
        <div className="flex flex-col items-center justify-center h-full text-center">
          <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
          <h3 className="font-semibold mb-2">Maps Unavailable</h3>
          <p className="text-sm text-gray-600 mb-4 max-w-md">{error}</p>
          <div className="bg-blue-50 p-4 rounded-lg w-full max-w-md">
            <p className="text-xs text-blue-800">
              <strong>To enable Google Maps:</strong><br />
              1. Get an API key from Google Cloud Console<br />
              2. Add it as VITE_GOOGLE_MAPS_API_KEY environment variable<br />
              3. Refresh the page
            </p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden">
        {loading ? (
          <div 
            className="flex items-center justify-center bg-gray-100"
            style={{ height }}
          >
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
              <p className="text-sm text-gray-600">Loading map...</p>
            </div>
          </div>
        ) : (
          <div ref={mapRef} style={{ height, width: '100%' }} />
        )}
      </Card>

      {isProvider && (
        <div className="flex gap-3">
          {!tracking ? (
            <Button 
              onClick={startTracking}
              className="flex-1 bg-green-600 hover:bg-green-700"
              disabled={!map}
            >
              <Navigation className="mr-2 h-4 w-4" />
              Start Live Tracking
            </Button>
          ) : (
            <Button 
              onClick={stopTracking}
              variant="destructive"
              className="flex-1"
            >
              <MapPin className="mr-2 h-4 w-4" />
              Stop Tracking
            </Button>
          )}
        </div>
      )}

      {tracking && currentLocation && (
        <Card className="p-3 bg-green-50 border-green-200">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></div>
            <p className="text-sm text-green-800">
              Live tracking active • Location updating every 3-5 seconds
            </p>
          </div>
        </Card>
      )}

      {providerLocation && customerLocation && (
        <div className="grid grid-cols-2 gap-3">
          <Card className="p-3">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 bg-blue-600 rounded-full"></div>
              <div>
                <p className="text-xs text-gray-600">Provider</p>
                <p className="text-sm font-medium">On the way</p>
              </div>
            </div>
          </Card>
          <Card className="p-3">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 bg-green-600 rounded-full"></div>
              <div>
                <p className="text-xs text-gray-600">Your Location</p>
                <p className="text-sm font-medium">Waiting</p>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
