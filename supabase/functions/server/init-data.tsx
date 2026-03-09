/**
 * Data Initialization Helper
 * 
 * This file provides functions to populate the database with mock data.
 * Can be called from backend endpoints or run manually for testing.
 */

import * as kv from "./kv_store.tsx";

// Tamil Nadu Regions
const tamilNaduRegions = [
  "Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem",
  "Tirunelveli", "Tiruppur", "Erode", "Vellore", "Thoothukudi",
  "Dindigul", "Thanjavur", "Ranipet", "Sivakasi", "Karur",
  "Udhagamandalam", "Hosur", "Nagercoil", "Kanchipuram", "Kumbakonam"
];

// Tamil origin names
const tamilFirstNames = [
  "Murugan", "Lakshmi", "Karthik", "Priya", "Senthil", "Divya", "Raja", "Anjali",
  "Vijay", "Meera", "Kumar", "Kavitha", "Rajesh", "Deepa", "Suresh", "Sangeetha",
  "Ramesh", "Pooja", "Ganesh", "Saraswathi", "Prakash", "Nithya", "Mohan", "Revathi",
  "Arun", "Mythili", "Selvam", "Karpagam", "Bala", "Kamala", "Gopi", "Valli"
];

const tamilLastNames = [
  "Kumar", "Raj", "Nathan", "Moorthy", "Pandian", "Selvam", "Rajan", "Murugan",
  "Krishnan", "Subramanian", "Narayanan", "Venkatesh", "Swamy", "Perumal", "Samy"
];

// Service types
const serviceTypes = [
  "Plumber", "Electrician", "Painter", "Mechanic", "Carpenter",
  "AC Repair", "Appliance Repair", "Pest Control", "Cleaning Service"
];

// Food types
const foodTypes = [
  "Vegetarian Meals", "Non-Vegetarian Meals", "Breakfast Items",
  "Snacks", "Bakery Items", "Beverages", "Fruits", "Mixed Items"
];

// Region coordinates (approximate centers)
const regionCoordinates: Record<string, { lat: number; lng: number }> = {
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

// Generate random Tamil name
const generateTamilName = () => {
  const firstName = tamilFirstNames[Math.floor(Math.random() * tamilFirstNames.length)];
  const lastName = tamilLastNames[Math.floor(Math.random() * tamilLastNames.length)];
  return `${firstName} ${lastName}`;
};

// Add random variation to coordinates (within ~5km radius)
const randomizeLocation = (lat: number, lng: number) => {
  const latVariation = (Math.random() - 0.5) * 0.05; // ~5km
  const lngVariation = (Math.random() - 0.5) * 0.05;
  return {
    lat: lat + latVariation,
    lng: lng + lngVariation
  };
};

/**
 * Initialize providers for a specific region
 */
export const initializeProviders = async (region: string, count: number = 200) => {
  const providers = [];
  const coords = regionCoordinates[region];
  
  if (!coords) {
    console.error(`No coordinates found for region: ${region}`);
    return;
  }

  for (let i = 0; i < count; i++) {
    const service = serviceTypes[Math.floor(Math.random() * serviceTypes.length)];
    const experience = Math.floor(Math.random() * 15) + 1;
    const rating = (Math.random() * 2 + 3).toFixed(1); // 3.0 to 5.0
    const completedJobs = Math.floor(Math.random() * 500);
    const trustScore = completedJobs > 300 ? "green" : completedJobs > 100 ? "yellow" : "red";
    const location = randomizeLocation(coords.lat, coords.lng);
    
    providers.push({
      id: `${region}-P-${i + 1}`,
      name: generateTamilName(),
      service,
      region,
      experience,
      rating: parseFloat(rating),
      completedJobs,
      trustScore,
      price: Math.floor(Math.random() * 300) + 200,
      distance: (Math.random() * 10).toFixed(1),
      available: Math.random() > 0.3,
      phone: `+91${Math.floor(Math.random() * 9000000000) + 1000000000}`,
      lat: location.lat,
      lng: location.lng,
      documents: {
        aadhar: true,
        pan: Math.random() > 0.3,
        drivingLicense: Math.random() > 0.5
      }
    });
  }

  // Store in KV database
  await kv.set(`providers:${region}`, providers);
  console.log(`Initialized ${count} providers for ${region}`);
  
  return providers;
};

/**
 * Initialize food donors for a specific region
 */
export const initializeFoodDonors = async (region: string, count: number = 200) => {
  const donors = [];
  const hotelPrefixes = ["Sri", "Annapoorna", "Saravana", "Sangeetha", "A2B", "Adyar", "Hotel"];
  const hotelSuffixes = ["Restaurant", "Hotel", "Bhavan", "Mess", "Paradise", "Grand"];
  const coords = regionCoordinates[region];
  
  if (!coords) {
    console.error(`No coordinates found for region: ${region}`);
    return;
  }

  for (let i = 0; i < count; i++) {
    const prefix = hotelPrefixes[Math.floor(Math.random() * hotelPrefixes.length)];
    const suffix = hotelSuffixes[Math.floor(Math.random() * hotelSuffixes.length)];
    const location = randomizeLocation(coords.lat, coords.lng);
    
    donors.push({
      id: `${region}-D-${i + 1}`,
      name: `${prefix} ${suffix}`,
      region,
      contactPerson: generateTamilName(),
      phone: `+91${Math.floor(Math.random() * 9000000000) + 1000000000}`,
      address: `${Math.floor(Math.random() * 500) + 1}, Main Road, ${region}`,
      totalDonations: Math.floor(Math.random() * 200),
      rating: (Math.random() * 1.5 + 3.5).toFixed(1),
      lat: location.lat,
      lng: location.lng
    });
  }

  await kv.set(`donors:${region}`, donors);
  console.log(`Initialized ${count} food donors for ${region}`);
  
  return donors;
};

/**
 * Initialize NGOs for a specific region
 */
export const initializeNGOs = async (region: string, count: number = 200) => {
  const ngos = [];
  const ngoNames = [
    "Akshaya Patra", "Food Bank", "Seva Foundation", "Annadanam Trust",
    "Hope Foundation", "Helping Hands", "Care Trust", "Smile Foundation",
    "Charity Organization", "Community Kitchen", "Feed India"
  ];
  const coords = regionCoordinates[region];
  
  if (!coords) {
    console.error(`No coordinates found for region: ${region}`);
    return;
  }

  for (let i = 0; i < count; i++) {
    const baseName = ngoNames[Math.floor(Math.random() * ngoNames.length)];
    const location = randomizeLocation(coords.lat, coords.lng);
    
    ngos.push({
      id: `${region}-N-${i + 1}`,
      name: `${baseName} - ${region}`,
      region,
      contactPerson: generateTamilName(),
      phone: `+91${Math.floor(Math.random() * 9000000000) + 1000000000}`,
      address: `${Math.floor(Math.random() * 500) + 1}, ${region}`,
      peopleServed: Math.floor(Math.random() * 5000) + 100,
      verified: Math.random() > 0.2,
      rating: (Math.random() * 1 + 4).toFixed(1),
      lat: location.lat,
      lng: location.lng
    });
  }

  await kv.set(`ngos:${region}`, ngos);
  console.log(`Initialized ${count} NGOs for ${region}`);
  
  return ngos;
};

/**
 * Initialize all data for all regions
 */
export const initializeAllData = async () => {
  console.log("Starting data initialization for all regions...");
  
  for (const region of tamilNaduRegions) {
    console.log(`\nInitializing data for ${region}...`);
    
    try {
      await initializeProviders(region, 200);
      await initializeFoodDonors(region, 200);
      await initializeNGOs(region, 200);
      
      console.log(`✓ ${region} completed`);
    } catch (error) {
      console.error(`✗ Error initializing ${region}:`, error);
    }
    
    // Small delay to avoid overwhelming the database
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  console.log("\n✓ Data initialization complete!");
  console.log(`Total: ${tamilNaduRegions.length * 600} records created`);
  
  return {
    success: true,
    regions: tamilNaduRegions.length,
    totalRecords: tamilNaduRegions.length * 600
  };
};

/**
 * Get statistics about initialized data
 */
export const getDataStats = async () => {
  const stats = {
    regions: tamilNaduRegions.length,
    providers: 0,
    donors: 0,
    ngos: 0
  };

  for (const region of tamilNaduRegions) {
    const providers = await kv.get(`providers:${region}`);
    const donors = await kv.get(`donors:${region}`);
    const ngos = await kv.get(`ngos:${region}`);

    if (providers) stats.providers += providers.length;
    if (donors) stats.donors += donors.length;
    if (ngos) stats.ngos += ngos.length;
  }

  return stats;
};
