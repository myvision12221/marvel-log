-- MARVEL LOG: optional YouTube trailer URL
-- Run once in Supabase Dashboard > SQL Editor.
ALTER TABLE public.marvel_works
ADD COLUMN IF NOT EXISTS trailer_url TEXT;
