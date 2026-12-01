-- Database Blueprint

-- Profile table (stores user account details and roles)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key, -- (supabase will create a new UUID for each student in auth.users when authorized)
  full_name text not null,
  email text not null,
  role text not null check (role in ('student', 'tutor', 'professor')) -- restricts to allow roles
);

-- Office hours table (office hour blocks created by hosts)
create table public.office_hours (
  id uuid default gen_random_uuid() primary key,
  host_id uuid references public.profiles(id) on delete cascade not null,
  course text not null, -- course code like CS180
  topic text,  -- probably optional?
  location text not null, -- room number
  starts_at timestamptz not null, -- start and end date and time: usage ('2026-10-23 18:25:00-07')
  ends_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'open', 'closed', 'canceled')) -- schedule state
);

-- Queues table (stores student queue sign-ups and TAs can see them
create table public.queue_entries (
  id uuid default gen_random_uuid() primary key,
  office_hours_id uuid references public.office_hours(id) on delete cascade not null,
  student_id uuid references public.profiles(id) on delete cascade not null,
  topic text not null, -- student topic needing help
  question text not null, -- optional? (prob) question
  status text not null default 'waiting' check (status in ('waiting', 'helping', 'done', 'not_present', 'left')), -- current queue state
  joined_at timestamptz default now() not null, -- timestamp when student joined
  helped_at timestamptz, -- timestamp when tutoring starts
  finished_at timestamptz, -- timestamp when tutoring finishes
  group_id uuid -- shared identifier for grouped students
);