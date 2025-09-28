-- Update ads table to support VAST ad fields
-- Add roll_type and timer fields to content JSONB structure

-- First, update the type constraint to include 'vast' (in case it was removed)
ALTER TABLE public.ads DROP CONSTRAINT IF EXISTS ads_type_check;
ALTER TABLE public.ads ADD CONSTRAINT ads_type_check CHECK (type IN ('banner', 'popup', 'interstitial', 'vast'));

-- Add comment to document the updated VAST ad structure
COMMENT ON TABLE public.ads IS 'Ads table supporting banner, popup, interstitial, and VAST video ads. VAST ads support preRoll, midRoll, postRoll, and onPauseRoll types.';

-- Add comment to document the updated content JSONB structure for VAST ads
COMMENT ON COLUMN public.ads.content IS 'JSONB content structure: 
- For VAST ads: {vast_url: string, roll_type: \
preRoll\|\midRoll\|\postRoll\|\onPauseRoll\, timer: number, html: string}
- For banner ads: {html: string, image_url: string, link_url: string, alt_text: string}
- For popup/interstitial: {html: string}';

-- Example of how to update existing VAST ads to include roll_type
-- UPDATE public.ads 
-- SET content = jsonb_set(content, '{roll_type}', '\preRoll\')
-- WHERE type = 'vast' AND content ? 'vast_url' AND NOT (content ? 'roll_type');
