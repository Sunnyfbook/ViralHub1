-- Update ads table to support overlay ads instead of VAST ads
-- Add new ad type 'overlay' and update content structure

-- First, update the type constraint to include 'overlay' and remove 'vast'
ALTER TABLE public.ads DROP CONSTRAINT IF EXISTS ads_type_check;
ALTER TABLE public.ads ADD CONSTRAINT ads_type_check CHECK (type IN ('banner', 'popup', 'interstitial', 'overlay'));

-- Update existing VAST ads to overlay type
UPDATE public.ads SET type = 'overlay' WHERE type = 'vast';

-- Add comment to document the new overlay ad structure
COMMENT ON TABLE public.ads IS 'Ads table supporting banner, popup, interstitial, and overlay video ads. Overlay ads support HTML, JavaScript, and URL formats.';

-- Add comment to document the content JSONB structure for overlay ads
COMMENT ON COLUMN public.ads.content IS 'JSONB content structure: 
- For overlay ads: {html: string, javascript: string, url: string, width: number, height: number, position: string, duration: number}
- For banner ads: {html: string, image_url: string, link_url: string, alt_text: string}
- For popup/interstitial: {html: string}';
