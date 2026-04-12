-- ============================================================
-- STEP 2: Fix script — safe to run even if things partially exist
-- ============================================================

-- 1. Create participation table if missing
CREATE TABLE IF NOT EXISTS public.participation (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  event_id uuid REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  joined_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(event_id, user_id)
);

-- 2. Create messages table if missing
CREATE TABLE IF NOT EXISTS public.messages (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  event_id uuid REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Create notifications table if missing
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  type text NOT NULL,
  message text NOT NULL,
  related_entity_id uuid,
  is_read boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Create bookmarks table if missing
CREATE TABLE IF NOT EXISTS public.bookmarks (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  event_id uuid REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id, event_id)
);

-- 5. Enable RLS on all tables
ALTER TABLE public.participation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;

-- 6. RLS policies for events (drop first to avoid duplicates)
DROP POLICY IF EXISTS "Events are viewable by authenticated users." ON public.events;
DROP POLICY IF EXISTS "Authenticated users can create events." ON public.events;
DROP POLICY IF EXISTS "Creators can update their events." ON public.events;

CREATE POLICY "Events are viewable by authenticated users." ON public.events
  FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can create events." ON public.events
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Creators can update their events." ON public.events
  FOR UPDATE USING (auth.uid() = creator_id);

-- 7. RLS policies for participation
DROP POLICY IF EXISTS "Participations are viewable by authenticated users." ON public.participation;
DROP POLICY IF EXISTS "Users can join events." ON public.participation;

CREATE POLICY "Participations are viewable by authenticated users." ON public.participation
  FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Users can join events." ON public.participation
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 8. RLS policies for messages
DROP POLICY IF EXISTS "Participants can read messages." ON public.messages;
DROP POLICY IF EXISTS "Participants can send messages." ON public.messages;

CREATE POLICY "Participants can read messages." ON public.messages
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.participation WHERE event_id = messages.event_id AND user_id = auth.uid())
  );
CREATE POLICY "Participants can send messages." ON public.messages
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.participation WHERE event_id = messages.event_id AND user_id = auth.uid())
    AND auth.uid() = user_id
  );

-- 9. RLS policies for notifications
DROP POLICY IF EXISTS "Users can see own notifications." ON public.notifications;
DROP POLICY IF EXISTS "Users can update own notifications." ON public.notifications;
DROP POLICY IF EXISTS "Users can delete own notifications." ON public.notifications;

CREATE POLICY "Users can see own notifications." ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own notifications." ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own notifications." ON public.notifications
  FOR DELETE USING (auth.uid() = user_id);

-- 10. RLS policies for bookmarks
DROP POLICY IF EXISTS "Users can see own bookmarks." ON public.bookmarks;
DROP POLICY IF EXISTS "Users can create own bookmarks." ON public.bookmarks;
DROP POLICY IF EXISTS "Users can delete own bookmarks." ON public.bookmarks;

CREATE POLICY "Users can see own bookmarks." ON public.bookmarks
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own bookmarks." ON public.bookmarks
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own bookmarks." ON public.bookmarks
  FOR DELETE USING (auth.uid() = user_id);

-- 11. Auto-join trigger: creator is automatically added to participation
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

-- 12. Enable realtime (safe — ignore if already added)
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
