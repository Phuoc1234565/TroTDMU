create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create type public.app_role as enum ('student', 'landlord', 'admin');
create type public.review_state as enum ('pending', 'approved', 'rejected', 'hidden');
create type public.room_state as enum ('available', 'rented');

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default '' check (length(display_name) <= 80),
  role public.app_role not null default 'student'
);

create function public.create_student_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.create_student_profile();
insert into public.profiles (id) select id from auth.users on conflict do nothing;

create table public.campuses (
  id uuid primary key default gen_random_uuid(),
  code text unique not null check (length(code) between 1 and 40),
  name text not null check (length(trim(name)) between 1 and 160),
  latitude numeric(8,5) not null check (latitude between -90 and 90),
  longitude numeric(8,5) not null check (longitude between -180 and 180),
  position extensions.geography(point,4326) generated always as
    (extensions.st_setsrid(extensions.st_makepoint(longitude::float8, latitude::float8),4326)::extensions.geography) stored
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id),
  campus_id uuid not null references public.campuses(id),
  slug text unique not null check (length(slug) <= 140 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (length(trim(title)) between 1 and 160),
  description text not null check (length(trim(description)) between 1 and 4000),
  rent_vnd integer not null check (rent_vnd > 0),
  area text not null check (length(trim(area)) between 1 and 120),
  approx_lat numeric(5,2) not null check (approx_lat between -90 and 90),
  approx_lng numeric(5,2) not null check (approx_lng between -180 and 180),
  approx_position extensions.geography(point,4326) generated always as
    (extensions.st_setsrid(extensions.st_makepoint(approx_lng::float8, approx_lat::float8),4326)::extensions.geography) stored,
  availability public.room_state not null default 'available',
  confirmed_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days'),
  review_status public.review_state not null default 'pending',
  check (expires_at > confirmed_at)
);
create index listings_owner_idx on public.listings(owner_id);
create index listings_public_expiry_idx on public.listings(expires_at) where review_status = 'approved';
create index listings_position_idx on public.listings using gist(approx_position);

create table public.moderation_events (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id),
  actor_id uuid not null references public.profiles(id),
  previous_status public.review_state not null,
  new_status public.review_state not null,
  reason text check (length(reason) <= 1000),
  created_at timestamptz not null default now()
);
create index moderation_events_listing_idx on public.moderation_events(listing_id, created_at);

alter table public.profiles enable row level security;
alter table public.campuses enable row level security;
alter table public.listings enable row level security;
alter table public.moderation_events enable row level security;

-- Remove Supabase's project-dependent default table privileges before adding a column allowlist.
revoke all on public.profiles, public.campuses, public.listings, public.moderation_events from public, anon, authenticated;
revoke all on function public.create_student_profile() from public, anon, authenticated;
grant select (id, display_name, role), update (display_name) on public.profiles to authenticated;
create policy profile_self_read on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profile_self_edit on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant select (id, code, name, latitude, longitude) on public.campuses to anon, authenticated;
create policy campus_read on public.campuses for select to anon, authenticated using (true);

create function public.my_role() returns public.app_role
language sql stable security invoker set search_path = '' as $$
  select role from public.profiles where id = (select auth.uid())
$$;
revoke all on function public.my_role() from public, anon, authenticated;
grant execute on function public.my_role() to authenticated;

grant select (id, owner_id, campus_id, slug, title, description, rent_vnd, area, approx_lat, approx_lng,
              availability, confirmed_at, expires_at, review_status) on public.listings to authenticated;
grant insert (campus_id, slug, title, description, rent_vnd, area, approx_lat, approx_lng, availability, confirmed_at, expires_at),
      update (campus_id, slug, title, description, rent_vnd, area, approx_lat, approx_lng, availability, confirmed_at, expires_at)
on public.listings to authenticated;

create policy listing_management_read on public.listings for select to authenticated
using ((owner_id = (select auth.uid()) and (select public.my_role()) = 'landlord') or (select public.my_role()) = 'admin');
create policy listing_owner_create on public.listings for insert to authenticated
with check (owner_id = (select auth.uid()) and (select public.my_role()) = 'landlord' and review_status = 'pending');
create policy listing_owner_edit on public.listings for update to authenticated
using (owner_id = (select auth.uid()) and (select public.my_role()) = 'landlord')
with check (owner_id = (select auth.uid()) and (select public.my_role()) = 'landlord');

create function public.require_review() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' or old.review_status = 'approved' then
    new.review_status := 'pending';
  end if;
  return new;
end;
$$;
revoke all on function public.require_review() from public, anon, authenticated;
create trigger listing_review_guard before insert or update of campus_id, slug, title, description, rent_vnd, area,
  approx_lat, approx_lng, availability, confirmed_at, expires_at on public.listings
for each row execute function public.require_review();

-- Intentional owner-rights read boundary. Both row filter and public projection live here.
create view public.public_listings with (security_barrier = true) as
select id, campus_id, slug, title, description, rent_vnd, area, approx_lat, approx_lng,
       availability, confirmed_at, expires_at
from public.listings where review_status = 'approved' and expires_at > now();
revoke all on public.public_listings from public, anon, authenticated;
grant select on public.public_listings to anon, authenticated;

grant select on public.moderation_events to authenticated;
create policy moderation_admin_read on public.moderation_events for select to authenticated
using ((select public.my_role()) = 'admin');

create function public.moderate_listing(target_id uuid, decision public.review_state, note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  previous public.review_state;
  cleaned text := nullif(btrim(note), '');
begin
  if (select public.my_role()) is distinct from 'admin'::public.app_role then
    raise exception 'Admin required' using errcode = '42501';
  end if;
  select review_status into strict previous from public.listings where id = target_id for update;
  if decision is null or not ((previous = 'pending' and decision in ('approved','rejected'))
        or (previous = 'approved' and decision = 'hidden')) then
    raise exception 'Invalid review transition' using errcode = '23514';
  end if;
  if decision in ('rejected','hidden') and cleaned is null then
    raise exception 'Reason required' using errcode = '23514';
  end if;
  update public.listings set review_status = decision where id = target_id;
  insert into public.moderation_events(listing_id, actor_id, previous_status, new_status, reason)
  values (target_id, auth.uid(), previous, decision, cleaned);
end;
$$;
revoke all on function public.moderate_listing(uuid,public.review_state,text) from public, anon, authenticated;
grant execute on function public.moderate_listing(uuid,public.review_state,text) to authenticated;
