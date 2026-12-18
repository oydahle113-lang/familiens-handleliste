-- Familiens handleliste: sikre, additive kolonner.
-- Kjor i Supabase SQL Editor ETTER sikkerhetskopi.
-- Beholder alle eksisterende rader og RLS-policyer.
ALTER TABLE public.shopping_items
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS product_ean text;
ALTER TABLE public.pantry_items
  ADD COLUMN IF NOT EXISTS product_ean text;
COMMENT ON COLUMN public.shopping_items.image_url IS 'Valgfri HTTPS-bildeadresse fra produktsok';
COMMENT ON COLUMN public.shopping_items.product_ean IS 'Valgfri EAN for presis identifikasjon';
