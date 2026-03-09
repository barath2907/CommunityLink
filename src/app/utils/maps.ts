import { Loader } from '@googlemaps/js-api-loader';

let googleMapsLoader: Loader | null = null;
let isLoaded = false;

// Initialize Google Maps
export const initGoogleMaps = async (apiKey: string): Promise<typeof google.maps> => {
  if (isLoaded && window.google?.maps) {
    return window.google.maps;
  }

  if (!googleMapsLoader) {
    googleMapsLoader = new Loader({
      apiKey,
      version: 'weekly',
      libraries: ['places', 'geometry'],
    });
  }

  await googleMapsLoader.load();
  isLoaded = true;
  return window.google.maps;
};

// Get user's current location
export const getCurrentLocation = (): Promise<GeolocationPosition> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
    });
  });
};

// Watch user's location in real-time
export const watchLocation = (
  callback: (position: GeolocationPosition) => void,
  errorCallback?: (error: GeolocationPositionError) => void
): number => {
  if (!navigator.geolocation) {
    throw new Error('Geolocation is not supported by your browser');
  }

  return navigator.geolocation.watchPosition(callback, errorCallback, {
    enableHighAccuracy: true,
    timeout: 5000,
    maximumAge: 0,
  });
};

// Clear location watch
export const clearLocationWatch = (watchId: number) => {
  navigator.geolocation.clearWatch(watchId);
};

// Calculate distance between two coordinates (Haversine formula)
export const calculateDistance = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const toRad = (value: number): number => {
  return (value * Math.PI) / 180;
};

// Create a map instance
export const createMap = (
  element: HTMLElement,
  options: google.maps.MapOptions
): google.maps.Map => {
  return new google.maps.Map(element, options);
};

// Create a marker
export const createMarker = (
  map: google.maps.Map,
  options: google.maps.MarkerOptions
): google.maps.Marker => {
  return new google.maps.Marker({
    ...options,
    map,
  });
};

// Create a polyline (route)
export const createPolyline = (
  map: google.maps.Map,
  path: google.maps.LatLngLiteral[],
  options?: google.maps.PolylineOptions
): google.maps.Polyline => {
  return new google.maps.Polyline({
    path,
    map,
    strokeColor: '#4F46E5',
    strokeOpacity: 1.0,
    strokeWeight: 4,
    ...options,
  });
};

// Get directions between two points
export const getDirections = async (
  origin: google.maps.LatLngLiteral,
  destination: google.maps.LatLngLiteral,
  travelMode: google.maps.TravelMode = google.maps.TravelMode.DRIVING
): Promise<google.maps.DirectionsResult> => {
  const directionsService = new google.maps.DirectionsService();

  return new Promise((resolve, reject) => {
    directionsService.route(
      {
        origin,
        destination,
        travelMode,
      },
      (result, status) => {
        if (status === google.maps.DirectionsStatus.OK && result) {
          resolve(result);
        } else {
          reject(new Error(`Directions request failed: ${status}`));
        }
      }
    );
  });
};

// Render directions on map
export const renderDirections = (
  map: google.maps.Map,
  result: google.maps.DirectionsResult
): google.maps.DirectionsRenderer => {
  const directionsRenderer = new google.maps.DirectionsRenderer({
    map,
    suppressMarkers: false,
    polylineOptions: {
      strokeColor: '#4F46E5',
      strokeWeight: 5,
    },
  });

  directionsRenderer.setDirections(result);
  return directionsRenderer;
};

// Geocode address to coordinates
export const geocodeAddress = async (
  address: string
): Promise<google.maps.GeocoderResult[]> => {
  const geocoder = new google.maps.Geocoder();

  return new Promise((resolve, reject) => {
    geocoder.geocode({ address }, (results, status) => {
      if (status === google.maps.GeocoderStatus.OK && results) {
        resolve(results);
      } else {
        reject(new Error(`Geocoding failed: ${status}`));
      }
    });
  });
};

// Reverse geocode coordinates to address
export const reverseGeocode = async (
  lat: number,
  lng: number
): Promise<google.maps.GeocoderResult[]> => {
  const geocoder = new google.maps.Geocoder();

  return new Promise((resolve, reject) => {
    geocoder.geocode({ location: { lat, lng } }, (results, status) => {
      if (status === google.maps.GeocoderStatus.OK && results) {
        resolve(results);
      } else {
        reject(new Error(`Reverse geocoding failed: ${status}`));
      }
    });
  });
};

// Tamil Nadu region coordinates (approximate centers)
export const tamilNaduCoordinates: Record<string, { lat: number; lng: number }> = {
  Chennai: { lat: 13.0827, lng: 80.2707 },
  Coimbatore: { lat: 11.0168, lng: 76.9558 },
  Madurai: { lat: 9.9252, lng: 78.1198 },
  Tiruchirappalli: { lat: 10.7905, lng: 78.7047 },
  Salem: { lat: 11.6643, lng: 78.146 },
  Tirunelveli: { lat: 8.7139, lng: 77.7567 },
  Tiruppur: { lat: 11.1085, lng: 77.3411 },
  Erode: { lat: 11.3410, lng: 77.7172 },
  Vellore: { lat: 12.9165, lng: 79.1325 },
  Thoothukudi: { lat: 8.7642, lng: 78.1348 },
  Dindigul: { lat: 10.3624, lng: 77.9694 },
  Thanjavur: { lat: 10.7870, lng: 79.1378 },
  Ranipet: { lat: 12.9229, lng: 79.3333 },
  Sivakasi: { lat: 9.4559, lng: 77.8009 },
  Karur: { lat: 10.9601, lng: 78.0766 },
  Udhagamandalam: { lat: 11.4064, lng: 76.6932 },
  Hosur: { lat: 12.7409, lng: 77.8253 },
  Nagercoil: { lat: 8.1790, lng: 77.4338 },
  Kanchipuram: { lat: 12.8342, lng: 79.7036 },
  Kumbakonam: { lat: 10.9617, lng: 79.3881 },
};

// Get coordinates for a Tamil Nadu region
export const getRegionCoordinates = (region: string): { lat: number; lng: number } | null => {
  return tamilNaduCoordinates[region] || null;
};
