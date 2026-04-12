-- Safe migration: adds missing columns only if they don't already exist.
-- Run this in your Supabase Dashboard → SQL Editor

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS max_capacity integer,
  ADD COLUMN IF NOT EXISTS poster_url text,
  ADD COLUMN IF NOT EXISTS tags text[],
  ADD COLUMN IF NOT EXISTS is_official boolean DEFAULT false;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS approval_status text DEFAULT 'approved';
