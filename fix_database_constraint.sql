-- Fix the ads table constraint to allow 'overlay' type
-- Run this in your Supabase SQL Editor

-- First, let's see what the current constraint allows
SELECT conname, consrc 
FROM pg_constraint 
WHERE conrelid = 'public.ads'::regclass 
AND conname = 'ads_type_check';

-- Drop the existing constraint
ALTER TABLE public.ads DROP CONSTRAINT IF EXISTS ads_type_check;

-- Add the new constraint that includes 'overlay'
ALTER TABLE public.ads ADD CONSTRAINT ads_type_check CHECK (type IN ('banner', 'popup', 'interstitial', 'vast', 'overlay'));

-- Update any existing 'vast' ads to 'overlay' if needed
-- UPDATE public.ads SET type = 'overlay' WHERE type = 'vast';

-- Verify the constraint
SELECT conname, consrc 
FROM pg_constraint 
WHERE conrelid = 'public.ads'::regclass 
AND conname = 'ads_type_check';
