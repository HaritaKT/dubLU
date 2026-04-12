-- dubLU Supabase Database Schema

-- 1. EXTENSIONS
create extension if not exists "uuid-ossp";

-- 2. TABLES

-- Users / Profiles Table (Linked to auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  email text unique not null,
  full_name text,
  avatar_url text,
  approval_status text default 'approved', -- 'pending', 'approved', 'rejected'
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Events Table
create table public.events (
  id uuid default uuid_generate_v4() primary key,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  description text,
  category text,
  event_date timestamp with time zone not null,
  location text,
  max_capacity integer,
  poster_url text,
  tags text[],
  is_official boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Participation Table (Users joining events)
create table public.participation (
  id uuid default uuid_generate_v4() primary key,
  event_id uuid references public.events(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  joined_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(event_id, user_id) -- Prevent duplicate joins
);

-- Messages Table (Real-time chat per event)
create table public.messages (
  id uuid default uuid_generate_v4() primary key,
  event_id uuid references public.events(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  content text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Notifications Table
create table public.notifications (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  type text not null, -- 'JOIN', 'MESSAGE', 'APPROVAL', etc.
  message text not null,
  related_entity_id uuid, -- event_id or message_id
  is_read boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Bookmarks Table
create table public.bookmarks (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  event_id uuid references public.events(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id, event_id)
);

-- 3. INDEXES
create index idx_events_date on public.events(event_date);
create index idx_messages_event on public.messages(event_id);
create index idx_participation_user on public.participation(user_id);
create index idx_notifications_user on public.notifications(user_id);
create index idx_bookmarks_user on public.bookmarks(user_id);

-- 4. TRIGGERS & FUNCTIONS

-- Ensure profile is created on user signup
create or replace function public.handle_new_user() 
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, approval_status)
  values (
    new.id, 
    new.email, 
    new.raw_user_meta_data->>'full_name',
    case 
      when new.raw_user_meta_data->>'host_type' = 'official' then 'pending'
      else 'approved'
    end
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Auto-add creator to participation
create or replace function public.auto_join_event_creator()
returns trigger as $$
begin
  insert into public.participation (event_id, user_id)
  values (new.id, new.creator_id);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_event_created
  after insert on public.events
  for each row execute procedure public.auto_join_event_creator();

-- Notify participants on new message (example logic)
create or replace function public.notify_on_new_message()
returns trigger as $$
declare
  participant record;
  event_title text;
begin
  -- Get event title
  select title into event_title from public.events where id = new.event_id;
  
  for participant in select user_id from public.participation where event_id = new.event_id and user_id != new.user_id
  loop
    insert into public.notifications (user_id, type, message, related_entity_id)
    values (participant.user_id, 'NEW_MESSAGE', 'New message in ' || event_title, new.event_id);
  end loop;
  return new;
end;
$$ language plpgsql security definer;

create trigger on_new_message
  after insert on public.messages
  for each row execute procedure public.notify_on_new_message();

-- 5. ROW LEVEL SECURITY (RLS)

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.participation enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.bookmarks enable row level security;

-- Profiles: Public read, owner update
create policy "Public profiles are viewable by everyone." on public.profiles for select using (true);
create policy "Users can insert their own profile." on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile." on public.profiles for update using (auth.uid() = id);

-- Events: Public read, authenticated users can insert, creator can update
create policy "Events are viewable by authenticated users." on public.events for select using (auth.role() = 'authenticated');
create policy "Authenticated users can create events." on public.events for insert with check (auth.role() = 'authenticated');
create policy "Creators can update their events." on public.events for update using (auth.uid() = creator_id);

-- Participation: Users can read all, insert only for themselves
create policy "Participations are viewable by authenticated users." on public.participation for select using (auth.role() = 'authenticated');
create policy "Users can join events." on public.participation for insert with check (auth.uid() = user_id);

-- Messages: Users can see messages if they participate, can insert if they participate
create policy "Participants can read messages." on public.messages for select 
using (exists (select 1 from public.participation where event_id = messages.event_id and user_id = auth.uid()));

create policy "Participants can send messages." on public.messages for insert 
with check (exists (select 1 from public.participation where event_id = messages.event_id and user_id = auth.uid()) and auth.uid() = user_id);

-- Notifications: Users can only see and update their own notifications
create policy "Users can see own notifications." on public.notifications for select using (auth.uid() = user_id);
create policy "Users can update own notifications." on public.notifications for update using (auth.uid() = user_id);

-- Bookmarks: Users can only see and manage their own bookmarks
create policy "Users can see own bookmarks." on public.bookmarks for select using (auth.uid() = user_id);
create policy "Users can create own bookmarks." on public.bookmarks for insert with check (auth.uid() = user_id);
create policy "Users can delete own bookmarks." on public.bookmarks for delete using (auth.uid() = user_id);

-- Enable Realtime
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.notifications;
