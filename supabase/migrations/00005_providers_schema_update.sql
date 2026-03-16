-- SQL Migration: Add Address and City fields to providers table
ALTER TABLE providers 
ADD COLUMN IF NOT EXISTS address TEXT,
ADD COLUMN IF NOT EXISTS city TEXT;
