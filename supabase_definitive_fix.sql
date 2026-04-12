-- ================================================================
-- dubLU — Definitive Fix Script
-- Safe to run even if things partially exist.
-- Run this ONCE in a fresh Supabase SQL Editor tab.
-- ================================================================

-- EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ================================================================
-- TABLES (safe — only created if missing)
-- ================================================================

CREATE TABLE IF NOT EXISTS public.participation (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  event_id uuid REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  joined_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(event_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  event_id uuid REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  type text NOT NULL,
  message text NOT NULL,
  related_entity_id uuid,
  is_read boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.bookmarks (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  event_id uuid REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id, event_id)
);

-- ================================================================
-- MISSING COLUMNS on existing tables (safe — IF NOT EXISTS)
-- ================================================================

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS max_capacity integer,
  ADD COLUMN IF NOT EXISTS poster_url text,
  ADD COLUMN IF NOT EXISTS tags text[],
  ADD COLUMN IF NOT EXISTS is_official boolean DEFAULT false;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS approval_status text DEFAULT 'approved';

-- ================================================================
-- INDEXES (safe — IF NOT EXISTS)
-- ================================================================

CREATE INDEX IF NOT EXISTS idx_events_date ON public.events(event_date);
CREATE INDEX IF NOT EXISTS idx_messages_event ON public.messages(event_id);
CREATE INDEX IF NOT EXISTS idx_participation_user ON public.participation(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON public.bookmarks(user_id);

-- ================================================================
-- FUNCTIONS & TRIGGERS
-- ================================================================

-- Profile creation on signup (safe — CREATE OR REPLACE)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, approval_status)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    CASE
      WHEN NEW.raw_user_meta_data->>'host_type' = 'official' THEN 'pending'
      ELSE 'approved'
    END
  ) ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- *** KEY FIX: ON CONFLICT DO NOTHING prevents rollback on duplicate ***
CREATE OR REPLACE FUNCTION public.auto_join_event_creator()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.participation (event_id, user_id)
  VALUES (NEW.id, NEW.creator_id)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_event_created ON public.events;
CREATE TRIGGER on_event_created
  AFTER INSERT ON public.events
  FOR EACH ROW EXECUTE PROCEDURE public.auto_join_event_creator();

-- Notify participants on new message
CREATE OR REPLACE FUNCTION public.notify_on_new_message()
RETURNS trigger AS $$
DECLARE
  participant record;
  event_title text;
BEGIN
  SELECT title INTO event_title FROM public.events WHERE id = NEW.event_id;
  FOR participant IN
    SELECT user_id FROM public.participation
    WHERE event_id = NEW.event_id AND user_id != NEW.user_id
  LOOP
    INSERT INTO public.notifications (user_id, type, message, related_entity_id)
    VALUES (participant.user_id, 'NEW_MESSAGE', 'New message in ' || event_title, NEW.event_id);
  END LOOP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_new_message ON public.messages;
CREATE TRIGGER on_new_message
  AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE PROCEDURE public.notify_on_new_message();

-- ================================================================
-- ROW LEVEL SECURITY
-- ================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;

-- Profiles
DROP POLICY IF EXISTS "Public profiles are viewable by everyone." ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile." ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile." ON public.profiles;
CREATE POLICY "Public profiles are viewable by everyone." ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile." ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile." ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Events
DROP POLICY IF EXISTS "Events are viewable by authenticated users." ON public.events;
DROP POLICY IF EXISTS "Authenticated users can create events." ON public.events;
DROP POLICY IF EXISTS "Creators can update their events." ON public.events;
CREATE POLICY "Events are viewable by authenticated users." ON public.events FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can create events." ON public.events FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Creators can update their events." ON public.events FOR UPDATE USING (auth.uid() = creator_id);

-- Participation
DROP POLICY IF EXISTS "Participations are viewable by authenticated users." ON public.participation;
DROP POLICY IF EXISTS "Users can join events." ON public.participation;
CREATE POLICY "Participations are viewable by authenticated users." ON public.participation FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Users can join events." ON public.participation FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Messages
DROP POLICY IF EXISTS "Participants can read messages." ON public.messages;
DROP POLICY IF EXISTS "Participants can send messages." ON public.messages;
CREATE POLICY "Participants can read messages." ON public.messages FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.participation WHERE event_id = messages.event_id AND user_id = auth.uid()));
CREATE POLICY "Participants can send messages." ON public.messages FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.participation WHERE event_id = messages.event_id AND user_id = auth.uid()) AND auth.uid() = user_id);

-- Notifications
DROP POLICY IF EXISTS "Users can see own notifications." ON public.notifications;
DROP POLICY IF EXISTS "Users can update own notifications." ON public.notifications;
DROP POLICY IF EXISTS "Users can delete own notifications." ON public.notifications;
CREATE POLICY "Users can see own notifications." ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own notifications." ON public.notifications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own notifications." ON public.notifications FOR DELETE USING (auth.uid() = user_id);

-- Bookmarks
DROP POLICY IF EXISTS "Users can see own bookmarks." ON public.bookmarks;
DROP POLICY IF EXISTS "Users can create own bookmarks." ON public.bookmarks;
DROP POLICY IF EXISTS "Users can delete own bookmarks." ON public.bookmarks;
CREATE POLICY "Users can see own bookmarks." ON public.bookmarks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own bookmarks." ON public.bookmarks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own bookmarks." ON public.bookmarks FOR DELETE USING (auth.uid() = user_id);

-- ================================================================
-- REALTIME (safe)
-- ================================================================

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
