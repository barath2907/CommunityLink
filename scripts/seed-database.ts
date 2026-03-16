import { createClient } from '@supabase/supabase-js';
import * as url from 'url';
import * as path from 'path';

// Load env variables
import 'dotenv/config';

import {
  allProviders,
  allFoodDonors,
  allNGOs,
  allUsers,
  allFoodDonations,
} from '../src/app/data/mockData.ts';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY; // Or Service Role Key for bypassing RLS

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials in .env");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function chunkedInsert(tableName: string, data: string | any[], chunkSize = 500) {
  console.log(`Inserting ${data.length} records into ${tableName}...`);
  for (let i = 0; i < data.length; i += chunkSize) {
    const chunk = data.slice(i, i + chunkSize);
    const { error } = await supabase.from(tableName).upsert(chunk, { onConflict: 'id' });
    if (error) {
      console.error(`Error inserting chunk ${i} - ${i + chunkSize} into ${tableName}:`, error);
    } else {
      console.log(`Inserted ${i + chunk.length}/${data.length} into ${tableName}`);
    }
  }
}

async function runSeed() {
  console.log("Starting data migration to Supabase...");

  // 1. Map Providers
  const formattedProviders = allProviders.map(p => ({
    id: p.id,
    name: p.name,
    service: p.service,
    region: p.region,
    experience: p.experience,
    rating: p.rating,
    completed_jobs: p.completedJobs,
    trust_score: p.trustScore,
    price: p.price,
    distance: p.distance,
    available: p.available,
    phone: p.phone,
    image_url: p.imageUrl,
    doc_aadhar: p.documents.aadhar,
    doc_pan: p.documents.pan,
    doc_driving_license: p.documents.drivingLicense
  }));

  // 2. Map Food Donors
  const formattedDonors = allFoodDonors.map(d => ({
    id: d.id,
    name: d.name,
    region: d.region,
    contact_person: d.contactPerson,
    phone: d.phone,
    address: d.address,
    total_donations: d.totalDonations,
    rating: d.rating
  }));

  // 3. Map NGOs
  const formattedNGOs = allNGOs.map(n => ({
    id: n.id,
    name: n.name,
    region: n.region,
    contact_person: n.contactPerson,
    phone: n.phone,
    address: n.address,
    people_served: n.peopleServed,
    verified: n.verified,
    rating: n.rating
  }));

  // 4. Map Users
  const formattedUsers = allUsers.map(u => ({
    id: u.id,
    name: u.name,
    phone: u.phone,
    role: u.role,
    region: u.region,
    joined_date: u.joinedDate,
    active: u.active
  }));

  // 5. Map Food Donations
  const formattedDonations = allFoodDonations.map(d => ({
      id: d.id,
      donor_name: d.donorName,
      food_type: d.foodType,
      quantity: d.quantity,
      pickup_time: d.pickupTime,
      location: d.location,
      region: d.region,
      status: d.status,
      posted_at: d.postedAt,
      distance: d.distance
  }));

  // Insert data in chunks
  await chunkedInsert('providers', formattedProviders);
  await chunkedInsert('food_donors', formattedDonors);
  await chunkedInsert('ngos', formattedNGOs);
  await chunkedInsert('app_users', formattedUsers);
  await chunkedInsert('food_donations', formattedDonations);
  
  console.log("Data migration complete!");
}

runSeed().catch(console.error);
