-- Enable Row Level Security on all tables

-- Plants table
create table if not exists public.plants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  species text,
  created_at timestamptz not null default now()
);

alter table public.plants enable row level security;

create policy "Users can manage their own plants"
  on public.plants
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Scans table
create table if not exists public.scans (
  id uuid primary key default gen_random_uuid(),
  plant_id uuid not null references public.plants(id) on delete cascade,
  image_url text not null,
  plantnet_result jsonb,
  kindwise_result jsonb,
  created_at timestamptz not null default now()
);

alter table public.scans enable row level security;

create policy "Users can manage scans for their plants"
  on public.scans
  for all
  using (
    exists (
      select 1 from public.plants
      where plants.id = scans.plant_id
        and plants.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.plants
      where plants.id = scans.plant_id
        and plants.user_id = auth.uid()
    )
  );

-- Insights table
create table if not exists public.insights (
  id uuid primary key default gen_random_uuid(),
  scan_id uuid not null references public.scans(id) on delete cascade,
  health_score integer not null check (health_score >= 0 and health_score <= 100),
  summary text not null,
  issues jsonb not null default '[]'::jsonb,
  care_tips jsonb not null default '[]'::jsonb,
  growth_notes text not null default '',
  created_at timestamptz not null default now()
);

alter table public.insights enable row level security;

create policy "Users can manage insights for their scans"
  on public.insights
  for all
  using (
    exists (
      select 1 from public.scans
      join public.plants on plants.id = scans.plant_id
      where scans.id = insights.scan_id
        and plants.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.scans
      join public.plants on plants.id = scans.plant_id
      where scans.id = insights.scan_id
        and plants.user_id = auth.uid()
    )
  );

-- Storage bucket for plant images
insert into storage.buckets (id, name, public)
values ('plant-images', 'plant-images', true)
on conflict (id) do nothing;

create policy "Authenticated users can upload plant images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'plant-images' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Plant images are publicly readable"
  on storage.objects for select
  to public
  using (bucket_id = 'plant-images');

create policy "Users can delete their own plant images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'plant-images' and auth.uid()::text = (storage.foldername(name))[1]);

-- Indexes for performance
create index if not exists plants_user_id_idx on public.plants(user_id);
create index if not exists scans_plant_id_idx on public.scans(plant_id);
create index if not exists insights_scan_id_idx on public.insights(scan_id);
create index if not exists scans_created_at_idx on public.scans(created_at desc);

-- Phase 3: Community plant care knowledge base
create table if not exists public.community_tips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  species text not null,
  tip_text text not null check (char_length(tip_text) <= 500),
  category text not null default 'General',
  upvotes integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.community_tips enable row level security;

create policy "Community tips are publicly readable"
  on public.community_tips for select
  to public
  using (true);

create policy "Authenticated users can create tips"
  on public.community_tips for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can delete their own tips"
  on public.community_tips for delete
  to authenticated
  using (auth.uid() = user_id);

create policy "Authenticated users can upvote"
  on public.community_tips for update
  to authenticated
  using (true)
  with check (true);

create index if not exists community_tips_species_idx on public.community_tips(species);
create index if not exists community_tips_upvotes_idx on public.community_tips(upvotes desc);
create index if not exists community_tips_category_idx on public.community_tips(category);

-- Phase 3: User preferences for seasonal care (location, hardiness zone)
create table if not exists public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  hardiness_zone text not null default '6',
  location_name text not null default '',
  hemisphere text not null default 'northern' check (hemisphere in ('northern', 'southern')),
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;

create policy "Users can manage their own preferences"
  on public.user_preferences for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create unique index if not exists user_preferences_user_id_idx on public.user_preferences(user_id);

-- Phase 3: trend summary cache (computed after each scan, optional performance optimization)
create table if not exists public.plant_trends (
  id uuid primary key default gen_random_uuid(),
  plant_id uuid not null references public.plants(id) on delete cascade,
  trend text not null check (trend in ('improving', 'declining', 'stable', 'insufficient_data')),
  latest_score integer,
  average_score integer,
  percent_change integer,
  updated_at timestamptz not null default now()
);

alter table public.plant_trends enable row level security;

create policy "Users can manage their own plant trends"
  on public.plant_trends for all
  using (exists (select 1 from public.plants where plants.id = plant_trends.plant_id and plants.user_id = auth.uid()))
  with check (exists (select 1 from public.plants where plants.id = plant_trends.plant_id and plants.user_id = auth.uid()));

create unique index if not exists plant_trends_plant_id_idx on public.plant_trends(plant_id);
