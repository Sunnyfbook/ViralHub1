-- Enhance VAST ads support with proper roll_type and timer fields
-- This migration ensures the database properly supports preroll, midroll, postroll, and on-pause VAST ads

-- Update existing VAST ads to have proper roll_type if missing
UPDATE public.ads 
SET content = jsonb_set(content, '{roll_type}', '"preRoll"')
WHERE type = 'vast' 
  AND content ? 'vast_url' 
  AND NOT (content ? 'roll_type');

-- Update existing VAST ads to have proper timer field if missing
UPDATE public.ads 
SET content = jsonb_set(content, '{timer}', 'null')
WHERE type = 'vast' 
  AND content ? 'vast_url' 
  AND NOT (content ? 'timer');

-- Add comment to document the enhanced VAST ad structure
COMMENT ON TABLE public.ads IS 'Ads table supporting banner, popup, interstitial, and VAST video ads. VAST ads support preRoll, midRoll, postRoll, and onPauseRoll types with timer support for mid-roll ads.';

-- Add comment to document the enhanced content JSONB structure
COMMENT ON COLUMN public.ads.content IS 'JSONB content structure: 
- For VAST ads: {vast_url: string, roll_type: "preRoll"|"midRoll"|"postRoll"|"onPauseRoll", timer: number|null, html: string, size: string, ad_text: string, v_align: string, ad_text_position: string, fallback_vast_urls: string[]}
- For banner ads: {html: string, image_url: string, link_url: string, alt_text: string}
- For popup/interstitial: {html: string}';

-- Create an index on the content JSONB field for better performance
CREATE INDEX IF NOT EXISTS idx_ads_content_vast_url ON public.ads USING gin ((content->>'vast_url')) WHERE type = 'vast';
CREATE INDEX IF NOT EXISTS idx_ads_content_roll_type ON public.ads USING gin ((content->>'roll_type')) WHERE type = 'vast';

-- Add a function to get VAST ads by roll type
CREATE OR REPLACE FUNCTION get_vast_ads_by_roll_type(roll_type_param text)
RETURNS TABLE (
  id uuid,
  name text,
  content jsonb,
  placement text,
  is_active boolean,
  priority integer
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    a.id,
    a.name,
    a.content,
    a.placement,
    a.is_active,
    a.priority
  FROM public.ads a
  WHERE a.type = 'vast'
    AND a.is_active = true
    AND (a.content->>'roll_type') = roll_type_param
  ORDER BY a.priority DESC, a.created_at DESC;
END;
$$ LANGUAGE plpgsql;

-- Add a function to get VAST ads by placement
CREATE OR REPLACE FUNCTION get_vast_ads_by_placement(placement_param text)
RETURNS TABLE (
  id uuid,
  name text,
  content jsonb,
  placement text,
  is_active boolean,
  priority integer,
  roll_type text
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    a.id,
    a.name,
    a.content,
    a.placement,
    a.is_active,
    a.priority,
    (a.content->>'roll_type') as roll_type
  FROM public.ads a
  WHERE a.type = 'vast'
    AND a.is_active = true
    AND a.placement = placement_param
  ORDER BY a.priority DESC, a.created_at DESC;
END;
$$ LANGUAGE plpgsql;
