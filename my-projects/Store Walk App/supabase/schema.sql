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
-- Note: when using service_role key from the server, RLS is bypassed.
-- These policies protect against direct client-side access.
create policy "Users can read own walks"
  on walks for select using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can insert walks"
  on walks for insert with check (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can update own walks"
  on walks for update using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can read walk images"
  on walk_images for select using (
    walk_id in (select id from walks where user_id = current_setting('request.jwt.claims', true)::json->>'sub')
  );

create policy "Users can insert walk images"
  on walk_images for insert with check (
    walk_id in (select id from walks where user_id = current_setting('request.jwt.claims', true)::json->>'sub')
  );

create policy "Users can update walk images"
  on walk_images for update using (
    walk_id in (select id from walks where user_id = current_setting('request.jwt.claims', true)::json->>'sub')
  );

-- Trigger to automatically keep image_count in sync
create or replace function update_walk_image_count()
returns trigger as $$
begin
  if TG_OP = 'INSERT' then
    update walks set image_count = (
      select count(*) from walk_images where walk_id = NEW.walk_id
    ) where id = NEW.walk_id;
  elsif TG_OP = 'DELETE' then
    update walks set image_count = (
      select count(*) from walk_images where walk_id = OLD.walk_id
    ) where id = OLD.walk_id;
  end if;
  return null;
end;
$$ language plpgsql;

create trigger walk_images_count_trigger
  after insert or delete on walk_images
  for each row execute function update_walk_image_count();

-- Create storage bucket for walk images
-- (Run this separately in Supabase Dashboard > Storage > New Bucket)
-- Bucket name: walk-images
-- Public: true
