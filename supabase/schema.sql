-- STRIDES 2K27 — Pragati University
-- Supabase Postgres Schema, RLS Policies, and Storage Bucket Setup

-- 1. Authorised admins table (never auto-populated on signup)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid()
  );
$$;

create policy "Admins can view admin_users"
  on public.admin_users for select
  using (public.is_admin());

-- 2. Festival information (single row)
create table if not exists public.festival_info (
  id text primary key default 'strides-2k27',
  festival_name text not null,
  university_name text not null,
  dates_label text not null,
  location text not null,
  tagline text not null,
  inauguration_at timestamptz not null default '2027-01-08T09:00:00+05:30',
  about_paragraphs jsonb not null default '[]'::jsonb,
  maps_url text,
  entrance_parking_notes text,
  updated_at timestamptz not null default now()
);

alter table public.festival_info enable row level security;

create policy "Public can read festival_info"
  on public.festival_info for select
  using (true);

create policy "Only admins can update festival_info"
  on public.festival_info for all
  using (public.is_admin())
  with check (public.is_admin());

-- 3. Departments directory
create table if not exists public.departments (
  id text primary key,
  festival_name text not null,
  department_name text not null,
  logo_url text,
  cover_image_url text,
  website_url text,
  accent_color text not null default '#d4af37',
  display_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint website_url_http_check check (
    website_url is null or website_url ~* '^https?://'
  )
);

alter table public.departments enable row level security;

create policy "Public can read published departments"
  on public.departments for select
  using (published = true or public.is_admin());

create policy "Only admins can manage departments"
  on public.departments for all
  using (public.is_admin())
  with check (public.is_admin());

-- 4. Published media gallery
create table if not exists public.media_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  media_type text not null check (media_type in ('image', 'video')),
  category text default 'highlight',
  url text not null check (url ~* '^https?://'),
  caption text,
  display_order integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.media_items enable row level security;

create policy "Public can read published media"
  on public.media_items for select
  using (published = true or public.is_admin());

create policy "Only admins can manage media"
  on public.media_items for all
  using (public.is_admin())
  with check (public.is_admin());

-- 5. Announcements (hidden when empty)
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'Update' check (category in ('Registration', 'Schedule', 'Update')),
  body text not null,
  link_url text check (link_url is null or link_url ~* '^https?://'),
  link_label text,
  display_order integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.announcements enable row level security;

create policy "Public can read published announcements"
  on public.announcements for select
  using (published = true or public.is_admin());

create policy "Only admins can manage announcements"
  on public.announcements for all
  using (public.is_admin())
  with check (public.is_admin());

-- 6. Approved Festival Help & Contact Coordinators
create table if not exists public.coordinators (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null,
  department text,
  email text,
  phone text,
  display_order integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.coordinators enable row level security;

create policy "Public can read published coordinators"
  on public.coordinators for select
  using (published = true or public.is_admin());

create policy "Only admins can manage coordinators"
  on public.coordinators for all
  using (public.is_admin())
  with check (public.is_admin());

-- 7. Storage bucket for logos, cover images, and gallery images
insert into storage.buckets (id, name, public)
values ('festival-media', 'festival-media', true)
on conflict (id) do nothing;

create policy "Public can view festival-media"
  on storage.objects for select
  using (bucket_id = 'festival-media');

create policy "Only admins can upload festival-media"
  on storage.objects for insert
  with check (bucket_id = 'festival-media' and public.is_admin());

create policy "Only admins can update festival-media"
  on storage.objects for update
  using (bucket_id = 'festival-media' and public.is_admin());

create policy "Only admins can delete festival-media"
  on storage.objects for delete
  using (bucket_id = 'festival-media' and public.is_admin());
