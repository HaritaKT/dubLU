-- ============================================================
-- STEP 1: Check what's missing (run this first, read the output)
-- ============================================================

-- Check if participation table exists
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' AND table_name = 'participation'
) AS participation_table_exists;

-- Check if the auto-join trigger exists
SELECT EXISTS (
  SELECT FROM information_schema.triggers
  WHERE trigger_name = 'on_event_created'
) AS auto_join_trigger_exists;

-- Check RLS policies on events table
SELECT policyname, cmd FROM pg_policies WHERE tablename = 'events';
