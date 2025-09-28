-- Fix the ads table to support overlay ads
-- Update the type constraint to include 'overlay' and remove 'vast'

-- First, drop the existing constraint
ALTER TABLE public.ads DROP CONSTRAINT IF EXISTS ads_type_check;

-- Add the new constraint that includes 'overlay'
ALTER TABLE public.ads ADD CONSTRAINT ads_type_check CHECK (type IN ('banner', 'popup', 'interstitial', 'overlay'));

-- Update any existing 'vast' ads to 'overlay'
UPDATE public.ads SET type = 'overlay' WHERE type = 'vast';
