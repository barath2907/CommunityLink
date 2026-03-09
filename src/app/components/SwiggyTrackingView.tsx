import { useState, useEffect, useCallback, useRef } from "react";
import { GoogleMap, useJsApiLoader, DirectionsRenderer, Marker } from "@react-google-maps/api";
import { ArrowLeft, Phone, MessageSquare, Star, Info } from "lucide-react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";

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
  
  // Get coordinates from booking details with fallback
  const userLoc = { 
    lat: booking.details?.userLocation?.lat || 13.0827, 
    lng: booking.details?.userLocation?.lng || 80.2707 
  };
  
  const providerLoc = { 
    lat: booking.details?.providerLocation?.lat || 13.0454, 
    lng: booking.details?.providerLocation?.lng || 80.2378 
  };
  
  const mapRef = useRef<google.maps.Map | null>(null);
  const routePoints = useRef<google.maps.LatLng[]>([]);
  const animationFrame = useRef<number>(0);
  const progressIndex = useRef<number>(0);

  const onLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
  }, []);

  const onUnmount = useCallback(() => {
    mapRef.current = null;
    cancelAnimationFrame(animationFrame.current);
  }, []);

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
        travelMode: (window.google.maps.TravelMode as any).TWO_WHEELER || window.google.maps.TravelMode.DRIVING,
      },
      (result, travelStatus) => {
        if (travelStatus === window.google.maps.DirectionsStatus.OK && result) {
          setDirections(result);
          
          const leg = result.routes[0].legs[0];
          setEta(leg.duration?.text || "Unknown");
          
          // Extract points for animation
          const path = result.routes[0].overview_path;
          routePoints.current = path;
          
          if (path.length > 0) {
            setCurrentPosition({ lat: path[0].lat(), lng: path[0].lng() });
            
            // Allow state update to finish before animating
            setTimeout(() => {
              startAnimation();
            }, 500);
          }
        } else {
          console.error(`error fetching directions ${travelStatus}`);
        }
      }
    );
  }, [isLoaded, apiKey]);

  const startAnimation = () => {
    if (!window.google) return;
    
    // Simple mock animation along the polyline points
    progressIndex.current = 0;
    
    let lastTime = performance.now();
    const speed = 0.05; // points per frame
    
    const animate = (time: number) => {
      progressIndex.current += speed;
      const points = routePoints.current;
      const idx = Math.floor(progressIndex.current);
      
      if (idx < points.length - 1) {
        const p1 = points[idx];
        const p2 = points[idx + 1];
        const fraction = progressIndex.current - idx;
        
        // interpolate
        const lat = p1.lat() + (p2.lat() - p1.lat()) * fraction;
        const lng = p1.lng() + (p2.lng() - p1.lng()) * fraction;
        
        setCurrentPosition({ lat, lng });
        
        // Update status based on progress
        const progressPct = idx / points.length;
        if (progressPct > 0.8) setStatus("Provider arriving soon");
        else if (progressPct > 0.2) setStatus("Provider is on the way");
        
        animationFrame.current = requestAnimationFrame(animate);
      } else if (points.length > 0) {
        // Arrived
        const last = points[points.length - 1];
        setCurrentPosition({ lat: last.lat(), lng: last.lng() });
        setStatus("Provider has arrived!");
        setEta("Arrived");
      }
    };
    
    animationFrame.current = requestAnimationFrame(animate);
  };

  if (!apiKey) {
    return (
      <div className="p-8 text-center bg-white flex flex-col items-center justify-center h-[calc(100vh-80px)]">
        <div className="flex flex-col items-center">
          <Info className="h-12 w-12 text-blue-500 mb-4" />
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
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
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
          center={directions ? undefined : userLoc} // Center managed by bounds if directions exist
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
          {directions && (
             <DirectionsRenderer 
               directions={directions} 
               options={{
                 suppressMarkers: true,
                 preserveViewport: false,
                 polylineOptions: {
                   strokeColor: "#4F46E5",
                   strokeWeight: 4,
                   strokeOpacity: 0.8
                 }
               }}
             />
          )}

          {/* User Location Marker */}
          <Marker 
            position={userLoc} 
            icon={{
               path: window.google?.maps?.SymbolPath?.CIRCLE,
               scale: 8,
               fillColor: '#EF4444', 
               fillOpacity: 1,
               strokeWeight: 2,
               strokeColor: '#FFFFFF',
            }}
          />

          {/* Animated Provider Marker */}
          {currentPosition && (
            <Marker 
              position={currentPosition} 
              icon={{
                 path: window.google?.maps?.SymbolPath?.FORWARD_CLOSED_ARROW,
                 scale: 6,
                 fillColor: '#10B981',
                 fillOpacity: 1,
                 strokeWeight: 2,
                 strokeColor: '#FFFFFF',
                 rotation: heading(routePoints.current, Math.floor(progressIndex.current))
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
                <Badge variant="secondary" className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-medium px-3 py-1 text-sm rounded-full">
                  {status}
                </Badge>
                <p className="text-xs text-gray-400 mt-2 flex items-center justify-end gap-1">
                  <Info className="h-3 w-3" /> Booking #{Math.floor(Math.random() * 90000 + 10000)}
                </p>
              </div>
            </div>

            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-4 flex items-center justify-between mb-4 border border-blue-100/50">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <img src={booking.provider?.imageUrl || "https://i.pravatar.cc/150?u=a042581f4e29026704d"} alt="Driver" className="w-[60px] h-[60px] rounded-full object-cover border-2 border-white shadow-sm" />
                  <div className="absolute -bottom-1 -right-1 bg-green-500 w-4 h-4 rounded-full border-2 border-white"></div>
                </div>
                <div>
                  <h3 className="font-bold text-lg text-gray-900">{booking.provider?.name || "Provider"}</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-sm font-medium text-gray-600">{booking.provider?.service || "Service"}</span>
                    <span className="text-gray-300 mx-1">•</span>
                    <div className="flex items-center text-sm font-medium text-gray-700 bg-white px-2 py-0.5 rounded shadow-sm">
                      <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400 mr-1" />
                      {booking.provider?.rating || "4.9"}
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="flex gap-3">
                <a href={`sms:${booking.provider?.phone || '+919876543210'}`} className="block">
                  <Button size="icon" variant="outline" className="rounded-full bg-white hover:bg-gray-50 h-10 w-10 shrink-0 border-gray-200 cursor-pointer">
                    <MessageSquare className="h-4 w-4 text-gray-600" />
                  </Button>
                </a>
                <a href={`tel:${booking.provider?.phone || '+919876543210'}`} className="block">
                  <Button size="icon" className="rounded-full h-10 w-10 shrink-0 bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-600/20 cursor-pointer">
                    <Phone className="h-4 w-4 text-white" />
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

  // Helper to calculate rotation angle
  function heading(path: google.maps.LatLng[], idx: number) {
    if (!window.google || !window.google.maps || !window.google.maps.geometry) return 0;
    if (idx >= path.length - 1) return 0;
    const p1 = path[idx];
    const p2 = path[idx + 1];
    return window.google.maps.geometry.spherical.computeHeading(p1, p2);
  }
}
