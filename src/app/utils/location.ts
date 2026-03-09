// Location detection utilities

export interface Location {
  latitude: number;
  longitude: number;
  accuracy: number;
}

export interface LocationError {
  code: number;
  message: string;
}

// Get current location using browser Geolocation API
export const getCurrentLocation = (): Promise<Location> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject({
        code: 0,
        message: "Geolocation is not supported by your browser"
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy
        });
      },
      (error) => {
        reject({
          code: error.code,
          message: error.message
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  });
};

// Watch location for live tracking (like Swiggy)
export const watchLocation = (
  onSuccess: (location: Location) => void,
  onError: (error: LocationError) => void
): number => {
  if (!navigator.geolocation) {
    onError({
      code: 0,
      message: "Geolocation is not supported by your browser"
    });
    return -1;
  }

  return navigator.geolocation.watchPosition(
    (position) => {
      onSuccess({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy
      });
    },
    (error) => {
      onError({
        code: error.code,
        message: error.message
      });
    },
    {
      enableHighAccuracy: true,
      timeout: 5000,
      maximumAge: 0
    }
  );
};

// Stop watching location
export const stopWatchingLocation = (watchId: number) => {
  if (navigator.geolocation && watchId !== -1) {
    navigator.geolocation.clearWatch(watchId);
  }
};

// Calculate distance between two points (Haversine formula)
export const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const R = 6371; // Radius of the Earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return Math.round(distance * 10) / 10; // Round to 1 decimal place
};

// Mock coordinates for Tamil Nadu cities (approximate)
export const cityCoordinates: Record<string, { lat: number; lng: number }> = {
  Chennai: { lat: 13.0827, lng: 80.2707 },
  Coimbatore: { lat: 11.0168, lng: 76.9558 },
  Madurai: { lat: 9.9252, lng: 78.1198 },
  Tiruchirappalli: { lat: 10.7905, lng: 78.7047 },
  Salem: { lat: 11.6643, lng: 78.1460 },
  Tirunelveli: { lat: 8.7139, lng: 77.7567 },
  Tiruppur: { lat: 11.1085, lng: 77.3411 },
  Erode: { lat: 11.3410, lng: 77.7172 },
  Vellore: { lat: 12.9165, lng: 79.1325 },
  Thoothukudi: { lat: 8.7642, lng: 78.1348 },
  Dindigul: { lat: 10.3673, lng: 77.9803 },
  Thanjavur: { lat: 10.7870, lng: 79.1378 },
  Ranipet: { lat: 12.9222, lng: 79.3333 },
  Sivakasi: { lat: 9.4520, lng: 77.8080 },
  Karur: { lat: 10.9601, lng: 78.0766 },
  Udhagamandalam: { lat: 11.4102, lng: 76.6950 },
  Hosur: { lat: 12.7409, lng: 77.8253 },
  Nagercoil: { lat: 8.1779, lng: 77.4344 },
  Kanchipuram: { lat: 12.8342, lng: 79.7036 },
  Kumbakonam: { lat: 10.9617, lng: 79.3881 }
};

// Detect region based on coordinates
export const detectRegion = (latitude: number, longitude: number): string => {
  let closestCity = "Chennai";
  let minDistance = Infinity;

  Object.entries(cityCoordinates).forEach(([city, coords]) => {
    const distance = calculateDistance(latitude, longitude, coords.lat, coords.lng);
    if (distance < minDistance) {
      minDistance = distance;
      closestCity = city;
    }
  });

  return closestCity;
};
