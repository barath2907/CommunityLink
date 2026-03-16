import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { GoogleMap, useJsApiLoader, Marker } from "@react-google-maps/api";
import { ArrowLeft, Phone, MapPin, Navigation, User as UserIcon, ExternalLink } from "lucide-react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";

const libraries: ("places" | "geometry")[] = ["places", "geometry"];

interface ProviderTrackingMapProps {
    booking: any;
    onClose: () => void;
}

import { updateBookingCoordinates } from "../services/api";

export default function ProviderTrackingMap({ booking, onClose }: ProviderTrackingMapProps) {
    // @ts-ignore
    const apiKey = import.meta.env?.VITE_GOOGLE_MAPS_API_KEY || "";
    const { isLoaded } = useJsApiLoader({
        id: 'google-map-script',
        googleMapsApiKey: apiKey,
        libraries
    });

    const [directions, setDirections] = useState<google.maps.DirectionsResult | null>(null);
    const [currentPosition, setCurrentPosition] = useState<google.maps.LatLngLiteral>({
        lat: Number(booking.provider_location_lat) || 13.0454,
        lng: Number(booking.provider_location_lng) || 80.2378
    });
    const [eta, setEta] = useState<string>("Calculating...");
    const [mapDistance, setMapDistance] = useState<string>("...");

    // Memoize coordinates to prevent unstable triggers
    const customerLoc = useMemo(() => ({
        lat: Number(booking.customer_location_lat) || 13.0827,
        lng: Number(booking.customer_location_lng) || 80.2707
    }), [booking.customer_location_lat, booking.customer_location_lng]);

    const providerLoc = useMemo(() => ({
        lat: Number(booking.provider_location_lat) || 13.0454,
        lng: Number(booking.provider_location_lng) || 80.2378
    }), [booking.provider_location_lat, booking.provider_location_lng]);

    // Memoize the path array to prevent unstable references
    const polylinePath = useMemo(() => [currentPosition || providerLoc, customerLoc], [currentPosition, providerLoc, customerLoc]);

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
                destination: customerLoc,
                travelMode: window.google.maps.TravelMode.DRIVING
            },
            (result, travelStatus) => {
                if (travelStatus === window.google.maps.DirectionsStatus.OK && result) {
                    setDirections(result);
                    const leg = result.routes[0].legs[0];
                    setEta(leg.duration?.text || "Unknown");
                    setMapDistance(leg.distance?.text || "Unknown");
                } else {
                    console.error(`Directions request failed: ${travelStatus}`);
                    setEta("Route Error");
                }
            }
        );
    }, [isLoaded, apiKey, providerLoc.lat, providerLoc.lng, customerLoc.lat, customerLoc.lng]);

    // 2. Real-Time Position Tracking
    useEffect(() => {
        if (!navigator.geolocation) {
            console.error("Geolocation is not supported");
            return;
        }

        const watchId = navigator.geolocation.watchPosition(
            async (pos) => {
                const newLat = Number(pos.coords.latitude);
                const newLng = Number(pos.coords.longitude);

                if (isNaN(newLat) || isNaN(newLng)) return;

                const newPos = { lat: newLat, lng: newLng };
                
                // Update local UI with functional update
                setCurrentPosition(prev => {
                    prevPosition.current = prev;
                    return newPos;
                });
                
                // Sync with DB
                try {
                    await updateBookingCoordinates(booking.id, newPos.lat, newPos.lng);
                } catch (err) {
                    console.error("Failed to sync GPS to DB:", err);
                }

                // If map exists, pan to follow
                if (mapRef.current) {
                    mapRef.current.panTo(newPos);
                }
            },
            (error) => console.error("GPS Watch Error:", error),
            {
                enableHighAccuracy: true,
                maximumAge: 5000,
                timeout: 10000
            }
        );

        return () => navigator.geolocation.clearWatch(watchId);
  }, [booking.id]);

  // 3. Auto-fit bounds when no directions exist
  useEffect(() => {
    if (mapRef.current && !directions && isLoaded) {
      const bounds = new window.google.maps.LatLngBounds();
      bounds.extend(customerLoc);
      bounds.extend(currentPosition || providerLoc);
      mapRef.current.fitBounds(bounds, { top: 50, bottom: 250, left: 50, right: 50 });
    }
  }, [directions, customerLoc, currentPosition, providerLoc, isLoaded]);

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

    if (!apiKey) {
        return (
            <div className="p-8 text-center bg-white flex flex-col items-center justify-center h-[calc(100vh-80px)]">
                <div className="flex flex-col items-center">
                    <Navigation className="h-12 w-12 text-blue-500 mb-4" />
                    <h3 className="font-bold text-lg">Google Maps Key Missing</h3>
                    <p className="text-gray-500 mt-2 max-w-md">Please ensure VITE_GOOGLE_MAPS_API_KEY is configured in your .env file.</p>
                    <Button variant="outline" className="mt-6" onClick={onClose}>
                        Go Back
                    </Button>
                </div>
            </div>
        );
    }

    if (!isLoaded) return (
        <div className="flex justify-center items-center h-[calc(100vh-80px)] bg-gray-50">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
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
                    className="rounded-full shadow-lg bg-white hover:bg-gray-100 h-12 w-12 border-2 text-blue-600 border-blue-100 zoom-in"
                >
                    <ArrowLeft className="h-6 w-6" />
                </Button>
            </div>

            <div className="absolute top-4 right-4 z-10 bg-blue-600 text-white px-4 py-2 rounded-full shadow-lg font-bold flex items-center gap-2">
                <Navigation className="h-5 w-5 fill-white" />
                Navigation Mode
            </div>

            {/* Map Section */}
            <div className="flex-1 relative">
                <GoogleMap
                    mapContainerStyle={{ width: '100%', height: '100%' }}
                    center={providerLoc} // Always provide a fallback center
                    zoom={14}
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

                    {/* Customer Location Marker */}
                    {window.google?.maps?.SymbolPath && (
                        <Marker
                            position={customerLoc}
                            icon={{
                                path: window.google.maps.SymbolPath.CIRCLE,
                                scale: 8,
                                fillColor: '#EF4444',
                                fillOpacity: 1,
                                strokeWeight: 2,
                                strokeColor: '#FFFFFF',
                            }}
                        />
                    )}

                    {/* Animated Provider Marker */}
                    {currentPosition && window.google?.maps?.SymbolPath && (
                        <Marker
                            position={currentPosition}
                            icon={{
                                path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
                                scale: 7,
                                fillColor: '#3B82F6',
                                fillOpacity: 1,
                                strokeWeight: 2,
                                strokeColor: '#FFFFFF',
                                rotation: calculateHeading(prevPosition.current, currentPosition)
                            }}
                        />
                    )}

                </GoogleMap>
            </div>

            {/* Bottom Navigation UI */}
            <div className="absolute bottom-0 w-full z-20">
                <Card className="rounded-t-3xl rounded-b-none border-t-4 border-blue-500 overflow-hidden shadow-[0_-10px_40px_rgba(0,0,0,0.15)] relative">

                    <div className="p-6 bg-white">
                        <div className="flex justify-between items-center mb-6">
                            <div className="flex-1">
                                <h2 className="text-3xl font-bold text-blue-700">{eta}</h2>
                                <p className="text-gray-500 font-medium">({mapDistance}) to Customer</p>
                            </div>

                            <div className="text-right">
                                <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 text-sm py-1">
                                    En Route
                                </Badge>
                            </div>
                        </div>

                        <div className="bg-gray-50 rounded-2xl p-4 flex items-center justify-between border border-gray-100">
                            <div className="flex items-center gap-4">
                                <div className="bg-white p-3 rounded-full shadow-sm border border-gray-100">
                                    <UserIcon className="h-6 w-6 text-gray-400" />
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 uppercase font-bold tracking-wider mb-1">Customer</p>
                                    <h3 className="font-bold text-gray-900 border-b pb-1 mb-1">{booking.customer_name || "Customer"}</h3>
                                </div>
                            </div>

                            <a href={`tel:+919876543210`}>
                                <Button size="icon" className="rounded-full h-12 w-12 shrink-0 bg-green-500 hover:bg-green-600 shadow-lg shadow-green-500/30 cursor-pointer">
                                    <Phone className="h-5 w-5 text-white" />
                                </Button>
                            </a>
                        </div>

                        <div className="mt-4 px-2">
                            <div className="flex items-start gap-3">
                                <MapPin className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                                <div>
                                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Destination</h4>
                                    <p className="text-gray-800 font-medium">{booking.address || "Fetching address..."}</p>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col gap-3 mt-4">
                            <a 
                                href={`https://www.google.com/maps/dir/?api=1&origin=${currentPosition.lat},${currentPosition.lng}&destination=${customerLoc.lat},${customerLoc.lng}&travelmode=driving`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full"
                            >
                                <Button className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-6 text-lg rounded-xl flex items-center justify-center gap-2 shadow-lg">
                                    <ExternalLink className="h-5 w-5" />
                                    Launch Native Navigation
                                </Button>
                            </a>
                            
                            <Button className="w-full bg-blue-600 hover:bg-blue-700 font-bold py-6 text-lg rounded-xl" onClick={onClose}>
                                End Tracking View
                            </Button>
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    );
}
