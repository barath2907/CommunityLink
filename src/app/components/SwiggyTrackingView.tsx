import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { GoogleMap, useJsApiLoader, Marker } from "@react-google-maps/api";
import { ArrowLeft, Phone, MessageSquare, Star, Info, CheckCircle2, ExternalLink } from "lucide-react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { supabase } from "../../lib/supabase";

const libraries: ("places" | "geometry")[] = ["places", "geometry"];

interface SwiggyTrackingViewProps {
  booking: {
    id?: string;
    otp?: string;
    provider: any;
    details: any;
  };
  onClose: () => void;
}

export default function SwiggyTrackingView({ booking, onClose }: SwiggyTrackingViewProps) {
  // @ts-ignore
  const apiKey = import.meta.env?.VITE_GOOGLE_MAPS_API_KEY || "";
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: apiKey,
    libraries
  });

  const [directions, setDirections] = useState<google.maps.DirectionsResult | null>(null);
  const [currentPosition, setCurrentPosition] = useState<google.maps.LatLngLiteral | null>(null);
  const [eta, setEta] = useState<string>("Calculating...");
  const [status, setStatus] = useState<string>("Provider assigned");
  
  // Memoize coordinates to prevent unstable triggers
  const userLoc = useMemo(() => ({ 
    lat: Number(booking.details?.userLocation?.lat) || 13.0827, 
    lng: Number(booking.details?.userLocation?.lng) || 80.2707 
  }), [booking.details?.userLocation?.lat, booking.details?.userLocation?.lng]);
  
  const providerLoc = useMemo(() => ({ 
    lat: Number(booking.details?.providerLocation?.lat) || 13.0454, 
    lng: Number(booking.details?.providerLocation?.lng) || 80.2378 
  }), [booking.details?.providerLocation?.lat, booking.details?.providerLocation?.lng]);

  const calculateHeading = (pos1: google.maps.LatLngLiteral, pos2: google.maps.LatLngLiteral) => {
    if (!window.google || !window.google.maps || !window.google.maps.geometry) return 0;
    
    const p1Lat = Number(pos1.lat);
    const p1Lng = Number(pos1.lng);
    const p2Lat = Number(pos2.lat);
    const p2Lng = Number(pos2.lng);

    if (isNaN(p1Lat) || isNaN(p1Lng) || isNaN(p2Lat) || isNaN(p2Lng)) return 0;

    return window.google.maps.geometry.spherical.computeHeading(
      new google.maps.LatLng(p1Lat, p1Lng),
      new google.maps.LatLng(p2Lat, p2Lng)
    );
  };
  
  
  const mapRef = useRef<google.maps.Map | null>(null);
  const prevPosition = useRef<google.maps.LatLngLiteral>(providerLoc);

  const onLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
  }, []);

  const onUnmount = useCallback(() => {
    mapRef.current = null;
  }, []);

  // 1. Initial Route Calculation
  useEffect(() => {
    if (!isLoaded || !apiKey) return;

    if (!window.google || !window.google.maps) {
      console.error("Google maps not loaded yet");
      return;
    }

    const directionsService = new window.google.maps.DirectionsService();

    directionsService.route(
      {
        origin: providerLoc,
        destination: userLoc,
        travelMode: window.google.maps.TravelMode.DRIVING
      },
      (result, travelStatus) => {
        if (travelStatus === window.google.maps.DirectionsStatus.OK && result) {
          console.log("Directions found!");
          setDirections(result);
          const leg = result.routes[0].legs[0];
          setEta(leg.duration?.text || "Unknown");
        } else {
          console.warn(`Directions status: ${travelStatus}`);
          setEta("Direct Route");
        }
      }
    );
  }, [isLoaded, apiKey, providerLoc.lat, providerLoc.lng, userLoc.lat, userLoc.lng]);

  // Memoize the path array to prevent unstable references causing 'setAt' errors
  const polylinePath = useMemo(() => [currentPosition || providerLoc, userLoc], [currentPosition, providerLoc, userLoc]);

  // 2. Real-Time Subscription to Provider Movement
  useEffect(() => {
    if (!booking.id) return;

    const channel = supabase
      .channel(`booking_tracking_${booking.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'app_bookings',
          filter: `id=eq.${booking.id}`
        },
        (payload: any) => {
          const updated = payload.new;
          if (updated.provider_location_lat && updated.provider_location_lng) {
            const newLat = Number(updated.provider_location_lat);
            const newLng = Number(updated.provider_location_lng);

            if (isNaN(newLat) || isNaN(newLng)) return;

            const newPos = { lat: newLat, lng: newLng };
            
            // Use functional update to avoid stale closures
            setCurrentPosition(prev => {
              if (prev) {
                prevPosition.current = prev;
              }
              return newPos;
            });
            
            // Pan map to follow if too far (optional logic)
            // For now just update position
            
            // Dynamic status update
            if (updated.status === 'completed') {
               setStatus("Provider has arrived!");
               setEta("Arrived");
            } else {
               setStatus("Provider is on the way");
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [booking.id]);

  // 3. Auto-fit bounds when no directions exist
  useEffect(() => {
    if (mapRef.current && !directions && isLoaded) {
      const bounds = new window.google.maps.LatLngBounds();
      bounds.extend(userLoc);
      bounds.extend(currentPosition || providerLoc);
      mapRef.current.fitBounds(bounds, { top: 50, bottom: 250, left: 50, right: 50 });
    }
  }, [directions, userLoc, currentPosition, providerLoc, isLoaded]);

  if (!apiKey) {
    return (
      <div className="p-8 text-center bg-white flex flex-col items-center justify-center h-[calc(100vh-80px)]">
        <div className="flex flex-col items-center">
          <Info className="h-12 w-12 text-orange-400 mb-4" />
          <h3 className="font-bold text-lg">Google Maps Key Missing</h3>
          <p className="text-gray-500 mt-2 max-w-md">Please ensure VITE_GOOGLE_MAPS_API_KEY is configured in your .env file with Directions and Maps JavaScript API enabled.</p>
          <Button variant="outline" className="mt-6" onClick={onClose}>
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  if (!isLoaded) return (
    <div className="flex justify-center items-center h-[calc(100vh-80px)] bg-gray-50">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
    </div>
  );

  return (
    <div className="flex flex-col h-[calc(100vh-73px)] bg-gray-100 overflow-hidden relative">
      {/* Back Button Overlay */}
      <div className="absolute top-4 left-4 z-10">
        <Button 
          variant="secondary" 
          size="icon" 
          onClick={onClose} 
          className="rounded-full shadow-lg bg-white hover:bg-gray-100"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
      </div>
      
      {/* Map Section */}
      <div className="flex-1 relative">
        <GoogleMap
          mapContainerStyle={{ width: '100%', height: '100%' }}
          center={userLoc} // Always provide a fallback center
          zoom={13}
          onLoad={onLoad}
          onUnmount={onUnmount}
          options={{
            disableDefaultUI: true,
            zoomControl: true,
            styles: [
              {
                featureType: "poi",
                elementType: "labels",
                stylers: [{ visibility: "off" }]
              }
            ]
          }}
        >
           {/* Simplified View: Removed crashing Polylines and Directions */}

          {/* User Location Marker */}
          <Marker 
            position={userLoc} 
            icon={window.google?.maps?.SymbolPath ? {
               path: window.google.maps.SymbolPath.CIRCLE,
               scale: 8,
               fillColor: '#EF4444', 
               fillOpacity: 1,
               strokeWeight: 2,
               strokeColor: '#FFFFFF',
            } : undefined}
          />

          {/* Animated Provider Marker */}
          {currentPosition && window.google?.maps?.SymbolPath && (
            <Marker 
              position={currentPosition} 
              icon={{
                 path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
                 scale: 6,
                 fillColor: '#10B981',
                 fillOpacity: 1,
                 strokeWeight: 2,
                 strokeColor: '#FFFFFF',
                 rotation: calculateHeading(prevPosition.current, currentPosition || providerLoc)
              }}
            />
          )}

        </GoogleMap>
        
        {/* OTP Floating Banner */}
        <div className="absolute top-4 right-4 z-10 bg-white rounded-xl shadow-lg border-2 border-yellow-400 px-4 py-2 flex flex-col items-center">
          <div className="text-[10px] font-bold text-gray-500 uppercase flex items-center gap-1 mb-1">
            <Star className="h-3 w-3 text-yellow-500 fill-yellow-500" /> Share OTP
          </div>
          <div className="text-xl font-mono font-bold tracking-widest text-gray-900">
            {booking.otp || "----"}
          </div>
        </div>
      </div>
      
      {/* Bottom Sheet UI */}
      <div className="absolute bottom-0 w-full z-20">
        <Card className="rounded-t-3xl rounded-b-none border-t border-gray-200 overflow-hidden shadow-[0_-4px_25px_rgba(0,0,0,0.1)]">
          
          <div className="w-full flex justify-center py-2 bg-gray-50 border-b">
            <div className="w-12 h-1.5 bg-gray-300 rounded-full"></div>
          </div>

          <div className="p-6 pb-8 bg-white">
            <div className="flex justify-between items-center mb-6">
              <div>
                <p className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-1">
                  Arriving in
                </p>
                <div className="flex items-end gap-2">
                  <h2 className="text-4xl font-bold text-gray-900">{eta}</h2>
                </div>
              </div>
              
              <div className="text-right">
                <Badge variant="secondary" className="bg-rose-50 text-rose-600 hover:bg-rose-100 font-medium px-3 py-1 text-sm rounded-full">
                  {status}
                </Badge>
                <p className="text-xs text-gray-400 mt-2 flex items-center justify-end gap-1">
                  <Info className="h-3 w-3" /> Booking #{booking.id || "BK-0000"}
                </p>
              </div>
            </div>

            <div className="bg-gradient-to-r from-orange-50 to-rose-50 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-orange-100/50">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <img 
                    src={booking?.provider?.imageUrl || "https://i.pravatar.cc/150?u=a042581f4e29026704d"} 
                    alt="Provider" 
                    className="h-16 w-16 rounded-full border-2 border-green-500 shadow-sm object-cover"
                  />
                  {booking?.provider?.imageUrl?.includes('verification_photos') && (
                    <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 shadow-sm">
                      <CheckCircle2 className="h-5 w-5 text-green-600 fill-green-100" />
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-lg text-gray-900 flex items-center gap-2">
                    {booking?.provider?.name || "Provider Name"}
                  </h3>
                  <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                    <Badge variant="secondary" className="bg-orange-50 text-orange-700 hover:bg-orange-50 border-orange-200">
                      <Star className="h-3 w-3 mr-1 fill-orange-500 text-orange-500" />
                      {booking?.provider?.rating || "4.9"}
                    </Badge>
                    <span>•</span>
                    <span>{booking?.provider?.service || "Service Professional"}</span>
                  </div>
                </div>
              </div>
              
              <div className="flex gap-2 w-full mt-4">
                 <a 
                   href={`https://www.google.com/maps/dir/?api=1&origin=${providerLoc.lat},${providerLoc.lng}&destination=${userLoc.lat},${userLoc.lng}&travelmode=driving`}
                   target="_blank"
                   rel="noopener noreferrer"
                   className="w-full"
                 >
                   <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold h-12 rounded-xl flex items-center justify-center gap-2 shadow-lg">
                     <ExternalLink className="h-4 w-4" />
                     Open in Google Maps
                   </Button>
                 </a>
              </div>

              <div className="flex gap-3 mt-4">
                <a href={`sms:${booking?.provider?.phone || '+919876543210'}`} className="block">
                  <Button size="icon" variant="outline" className="rounded-full bg-white hover:bg-gray-50 h-10 w-10 shrink-0 border-gray-200 cursor-pointer text-gray-600">
                    <MessageSquare className="h-4 w-4" />
                  </Button>
                </a>
                <a href={`tel:${booking?.provider?.phone || '+919876543210'}`} className="block">
                  <Button size="icon" className="rounded-full h-10 w-10 bg-green-500 hover:bg-green-600 shadow-md shrink-0 cursor-pointer">
                    <Phone className="h-4 w-4" />
                  </Button>
                </a>
              </div>
            </div>

            <div className="space-y-3 px-2 mt-4">
               <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-sm text-gray-500">Service Address</span>
                  <span className="text-sm font-medium truncate max-w-[200px]">{booking.details?.address || "Current Location"}</span>
               </div>
               <div className="flex justify-between items-center py-2">
                  <span className="text-sm text-gray-500">Total Amount</span>
                  <span className="text-sm font-bold text-gray-900">₹{booking.details?.totalPrice || "0"}</span>
               </div>
            </div>

          </div>
        </Card>
      </div>
    </div>
  );
}
