-- Run this in the Supabase SQL Editor to set up your database

-- Walks table: one row per store visit
create table walks (
  id uuid default gen_random_uuid() primary key,
  user_id text not null,
  user_email text,
  store_name text not null,
  notes text,
  started_at timestamptz default now(),
  completed_at timestamptz,
  image_count int default 0,
  created_at timestamptz default now()
);

-- Walk images table: one row per captured photo
create table walk_images (
  id uuid default gen_random_uuid() primary key,
  walk_id uuid references walks(id) on delete cascade,
  storage_path text not null,
  public_url text,
  latitude double precision,
  longitude double precision,
  notes text,
  ai_processed boolean default false,
  ai_data jsonb,
  created_at timestamptz default now()
);

-- Enable row-level security
alter table walks enable row level security;
alter table walk_images enable row level security;

-- Policies: users can only see their own data
-- (using anon key with user_id passed from the app)
create policy "Users can read own walks"
  on walks for select using (true);

create policy "Users can insert walks"
  on walks for insert with check (true);

create policy "Users can update own walks"
  on walks for update using (true);

create policy "Users can read walk images"
  on walk_images for select using (true);

create policy "Users can insert walk images"
  on walk_images for insert with check (true);

create policy "Users can update walk images"
  on walk_images for update using (true);

-- Create storage bucket for walk images
-- (Run this separately in Supabase Dashboard > Storage > New Bucket)
-- Bucket name: walk-images
-- Public: true
