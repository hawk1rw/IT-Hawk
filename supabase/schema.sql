-- IT HAWK_RW portfolio schema
-- Run this file in Supabase Dashboard > SQL Editor.
-- Create an Auth user first, then grant admin access using the SQL at the bottom.

create extension if not exists pgcrypto;

create table if not exists public.portfolio_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_portfolio_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.portfolio_admins
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_portfolio_admin() from public;
grant execute on function public.is_portfolio_admin() to anon, authenticated;

create table if not exists public.portfolio_projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '',
  category text not null default 'websites' check (category in ('websites','design','video')),
  media_url text,
  media_type text check (media_type is null or media_type in ('image','video')),
  project_url text,
  published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.portfolio_profile (
  id integer primary key check (id = 1),
  display_name text not null default 'IT HAWK_RW',
  tagline text not null default 'Creative Mind. Digital Builder.',
  contact_email text,
  whatsapp_url text,
  social_links jsonb not null default '{}'::jsonb,
  profile_image_url text,
  updated_at timestamptz not null default now()
);

insert into public.portfolio_profile (id) values (1)
on conflict (id) do nothing;

alter table public.portfolio_admins enable row level security;
alter table public.portfolio_projects enable row level security;
alter table public.portfolio_profile enable row level security;

drop policy if exists "Public can read published projects" on public.portfolio_projects;
create policy "Public can read published projects"
on public.portfolio_projects for select to anon, authenticated
using (published = true or public.is_portfolio_admin());

drop policy if exists "Admins can insert projects" on public.portfolio_projects;
create policy "Admins can insert projects"
on public.portfolio_projects for insert to authenticated
with check (public.is_portfolio_admin());

drop policy if exists "Admins can update projects" on public.portfolio_projects;
create policy "Admins can update projects"
on public.portfolio_projects for update to authenticated
using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());

drop policy if exists "Admins can delete projects" on public.portfolio_projects;
create policy "Admins can delete projects"
on public.portfolio_projects for delete to authenticated
using (public.is_portfolio_admin());

drop policy if exists "Public can read profile" on public.portfolio_profile;
create policy "Public can read profile"
on public.portfolio_profile for select to anon, authenticated
using (true);

drop policy if exists "Admins can insert profile" on public.portfolio_profile;
create policy "Admins can insert profile"
on public.portfolio_profile for insert to authenticated
with check (public.is_portfolio_admin());

drop policy if exists "Admins can update profile" on public.portfolio_profile;
create policy "Admins can update profile"
on public.portfolio_profile for update to authenticated
using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-media','portfolio-media',true,104857600,array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "Public can view portfolio media" on storage.objects;
create policy "Public can view portfolio media" on storage.objects for select to anon,authenticated using (bucket_id='portfolio-media');
drop policy if exists "Admins can upload portfolio media" on storage.objects;
create policy "Admins can upload portfolio media" on storage.objects for insert to authenticated with check (bucket_id='portfolio-media' and public.is_portfolio_admin());
drop policy if exists "Admins can update portfolio media" on storage.objects;
create policy "Admins can update portfolio media" on storage.objects for update to authenticated using (bucket_id='portfolio-media' and public.is_portfolio_admin()) with check (bucket_id='portfolio-media' and public.is_portfolio_admin());
drop policy if exists "Admins can delete portfolio media" on storage.objects;
create policy "Admins can delete portfolio media" on storage.objects for delete to authenticated using (bucket_id='portfolio-media' and public.is_portfolio_admin());


-- Explicit API-role privileges (RLS policies above still enforce row access).
grant usage on schema public to anon, authenticated;
grant select on public.portfolio_projects to anon, authenticated;
grant select, insert, update, delete on public.portfolio_projects to authenticated;
grant select on public.portfolio_profile to anon, authenticated;
grant insert, update on public.portfolio_profile to authenticated;
grant execute on function public.is_portfolio_admin() to anon, authenticated;

-- Keep common public gallery queries efficient as the portfolio grows.
create index if not exists portfolio_projects_public_sort_idx
  on public.portfolio_projects (published, sort_order, created_at desc);
create index if not exists portfolio_projects_created_idx
  on public.portfolio_projects (created_at desc);

-- After creating your account in Supabase Authentication > Users, copy its UUID and run:
-- insert into public.portfolio_admins (user_id) values ('YOUR-AUTH-USER-UUID') on conflict do nothing;
