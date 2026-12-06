alter table public.listings
  add column deposit_vnd integer check (deposit_vnd between 0 and 100000000),
  add column recurring_vnd integer check (recurring_vnd between 0 and 100000000),
  add column one_time_vnd integer check (one_time_vnd between 0 and 100000000),
  add column electricity_unit_vnd integer check (electricity_unit_vnd between 0 and 100000),
  add column water_unit_vnd integer check (water_unit_vnd between 0 and 1000000),
  add column is_demo boolean not null default false,
  add column photo_ids uuid[] not null default '{}' check (cardinality(photo_ids) <= 3 and array_position(photo_ids, null) is null);

update public.listings set is_demo = true where slug like 'gd1-%' and exists (
  select 1 from public.campuses where campuses.id = listings.campus_id and campuses.code = 'GD1-TEST'
);

grant select (deposit_vnd, recurring_vnd, one_time_vnd, electricity_unit_vnd, water_unit_vnd, is_demo, photo_ids),
      insert (deposit_vnd, recurring_vnd, one_time_vnd, electricity_unit_vnd, water_unit_vnd, is_demo, photo_ids),
      update (deposit_vnd, recurring_vnd, one_time_vnd, electricity_unit_vnd, water_unit_vnd, is_demo, photo_ids)
  on public.listings to authenticated;

drop trigger listing_review_guard on public.listings;
create trigger listing_review_guard before insert or update of campus_id, slug, title, description, rent_vnd, area,
  approx_lat, approx_lng, deposit_vnd, recurring_vnd, one_time_vnd,
  electricity_unit_vnd, water_unit_vnd, is_demo, photo_ids on public.listings
for each row execute function public.require_review();

create or replace function public.require_review() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' or old.review_status in ('approved','rejected','hidden') then
    new.review_status := 'pending';
  end if;
  return new;
end;
$$;

create or replace view public.public_listings with (security_barrier = true) as
select id, campus_id, slug, title, description, rent_vnd, area, approx_lat, approx_lng,
       availability, confirmed_at, expires_at, deposit_vnd, recurring_vnd, one_time_vnd,
       electricity_unit_vnd, water_unit_vnd, is_demo, photo_ids
from public.listings where review_status = 'approved' and expires_at > now();
