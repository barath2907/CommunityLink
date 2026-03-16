// Tamil Nadu Regions
export const tamilNaduRegions = [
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
  "Arun", "Mythili", "Selvam", "Karpagam", "Bala", "Kamala", "Gopi", "Valli",
  "Siva", "Malini", "Mani", "Renuka", "Vinoth", "Jaya", "Gopal", "Mala",
  "Devi", "Arjun", "Shanthi", "Ravi", "Vasanthi", "Kiran", "Radha", "Anand",
  "Parvathi", "Naveen", "Chitra", "Manoj", "Lalitha", "Sathish", "Gayathri", "Hari",
  "Sumathi", "Karthi", "Padma", "Selvakumar", "Indira", "Mahesh", "Vimala", "Saravanan",
  "Yamuna", "Murali", "Usha", "Pandian", "Shobana", "Arulraj", "Vaishali", "Senthilkumar",
  "Bhavani", "Raghu", "Janaki", "Ramkumar", "Thenmozhi", "Surya", "Kannagi", "Vignesh"
];

const tamilLastNames = [
  "Kumar", "Raj", "Nathan", "Moorthy", "Pandian", "Selvam", "Rajan", "Murugan",
  "Krishnan", "Subramanian", "Narayanan", "Venkatesh", "Swamy", "Perumal", "Samy",
  "Chettiar", "Naidu", "Reddy", "Pillai", "Nair"
];

// Generate random Tamil name
export const generateTamilName = () => {
  const firstName = tamilFirstNames[Math.floor(Math.random() * tamilFirstNames.length)];
  const lastName = tamilLastNames[Math.floor(Math.random() * tamilLastNames.length)];
  return `${firstName} ${lastName}`;
};

// Service types
export const serviceTypes = [
  "Plumber", "Electrician", "Painter", "Mechanic", "Carpenter",
  "AC Repair", "Appliance Repair", "Pest Control", "Cleaning Service", "Acting Driver"
];

// Food types
export const foodTypes = [
  "Vegetarian Meals", "Non-Vegetarian Meals", "Breakfast Items",
  "Snacks", "Bakery Items", "Beverages", "Fruits", "Mixed Items"
];

// Generate provider data
export const generateProviders = (region: string, count: number = 200) => {
  const providers = [];
  for (let i = 0; i < count; i++) {
    const service = serviceTypes[Math.floor(Math.random() * serviceTypes.length)];
    const experience = Math.floor(Math.random() * 15) + 1;
    const rating = (Math.random() * 2 + 3).toFixed(1); // 3.0 to 5.0
    const completedJobs = Math.floor(Math.random() * 500);
    const trustScore = completedJobs > 300 ? "green" : completedJobs > 100 ? "yellow" : "red";
    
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
      phone: `+91 ${Math.floor(Math.random() * 9000000000) + 1000000000}`,
      imageUrl: `https://i.pravatar.cc/150?img=${(i % 70) + 1}`,
      documents: {
        aadhar: true,
        pan: Math.random() > 0.3,
        drivingLicense: service === "Acting Driver" ? true : Math.random() > 0.5
      }
    });
  }
  return providers;
};

// Generate food donors (hotels)
export const generateFoodDonors = (region: string, count: number = 200) => {
  const donors = [];
  const hotelPrefixes = ["Sri", "Annapoorna", "Saravana", "Sangeetha", "A2B", "Adyar", "Hotel"];
  const hotelSuffixes = ["Restaurant", "Hotel", "Bhavan", "Mess", "Paradise", "Grand"];
  
  for (let i = 0; i < count; i++) {
    const prefix = hotelPrefixes[Math.floor(Math.random() * hotelPrefixes.length)];
    const suffix = hotelSuffixes[Math.floor(Math.random() * hotelSuffixes.length)];
    
    donors.push({
      id: `${region}-D-${i + 1}`,
      name: `${prefix} ${suffix}`,
      region,
      contactPerson: generateTamilName(),
      phone: `+91 ${Math.floor(Math.random() * 9000000000) + 1000000000}`,
      address: `${Math.floor(Math.random() * 500) + 1}, Main Road, ${region}`,
      totalDonations: Math.floor(Math.random() * 200),
      rating: (Math.random() * 1.5 + 3.5).toFixed(1)
    });
  }
  return donors;
};

// Generate NGOs
export const generateNGOs = (region: string, count: number = 200) => {
  const ngos = [];
  const ngoNames = [
    "Akshaya Patra", "Food Bank", "Seva Foundation", "Annadanam Trust",
    "Hope Foundation", "Helping Hands", "Care Trust", "Smile Foundation",
    "Charity Organization", "Community Kitchen", "Feed India"
  ];
  
  for (let i = 0; i < count; i++) {
    const baseName = ngoNames[Math.floor(Math.random() * ngoNames.length)];
    
    ngos.push({
      id: `${region}-N-${i + 1}`,
      name: `${baseName} - ${region}`,
      region,
      contactPerson: generateTamilName(),
      phone: `+91 ${Math.floor(Math.random() * 9000000000) + 1000000000}`,
      address: `${Math.floor(Math.random() * 500) + 1}, ${region}`,
      peopleServed: Math.floor(Math.random() * 5000) + 100,
      verified: Math.random() > 0.2,
      rating: (Math.random() * 1 + 4).toFixed(1)
    });
  }
  return ngos;
};

// Generate all users (10,000 users)
export const generateAllUsers = () => {
  const users = [];
  const roles = ["customer", "provider", "foodDonor", "ngo"];
  
  for (let i = 0; i < 10000; i++) {
    const region = tamilNaduRegions[Math.floor(Math.random() * tamilNaduRegions.length)];
    const role = roles[Math.floor(Math.random() * roles.length)];
    
    users.push({
      id: `USER-${i + 1}`,
      name: generateTamilName(),
      phone: `+91 ${Math.floor(Math.random() * 9000000000) + 1000000000}`,
      role,
      region,
      joinedDate: new Date(2024, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1).toISOString(),
      active: Math.random() > 0.1
    });
  }
  return users;
};

// Generate food donations
export const generateFoodDonations = (region: string, count: number = 50) => {
  const donations = [];
  
  for (let i = 0; i < count; i++) {
    const foodType = foodTypes[Math.floor(Math.random() * foodTypes.length)];
    const quantity = Math.floor(Math.random() * 50) + 10;
    const status = ["available", "picked", "expired"][Math.floor(Math.random() * 3)];
    
    donations.push({
      id: `${region}-FD-${i + 1}`,
      donorName: generateFoodDonors(region, 1)[0].name,
      foodType,
      quantity: `${quantity} servings`,
      pickupTime: new Date(Date.now() + Math.random() * 86400000).toISOString(),
      location: `${region}`,
      region,
      status,
      postedAt: new Date(Date.now() - Math.random() * 3600000).toISOString(),
      distance: (Math.random() * 8).toFixed(1)
    });
  }
  return donations;
};

// Pre-generate all data for Tamil Nadu regions
export const allProviders = tamilNaduRegions.flatMap(region => generateProviders(region, 200));
export const allFoodDonors = tamilNaduRegions.flatMap(region => generateFoodDonors(region, 200));
export const allNGOs = tamilNaduRegions.flatMap(region => generateNGOs(region, 200));
export const allUsers = generateAllUsers();
export const allFoodDonations = tamilNaduRegions.flatMap(region => generateFoodDonations(region, 50));

// Helper to get data by region
export const getProvidersByRegion = (region: string) => {
  return allProviders.filter(p => p.region === region);
};

export const getFoodDonationsByRegion = (region: string) => {
  return allFoodDonations.filter(d => d.region === region);
};

export const getNGOsByRegion = (region: string) => {
  return allNGOs.filter(n => n.region === region);
};

// Current user mock (can be changed based on login)
export let currentUser = {
  id: "USER-1",
  name: "Barath",
  phone: "+91 9840157246",
  Email: "barathkamalesh@gmail.com",
  role: "customer",
  region: "Chennai"
};

export const setCurrentUser = (user: typeof currentUser) => {
  currentUser = user;
};
