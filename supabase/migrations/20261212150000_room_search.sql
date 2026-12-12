alter table public.listings add column amenities text[] not null default '{}' check (
  cardinality(amenities) <= 6 and array_position(amenities, null) is null and
  amenities <@ array['wifi','parking','ac','furnished','private-bath','cooking']::text[]
);
grant select (amenities), insert (amenities), update (amenities) on public.listings to authenticated;

drop trigger listing_review_guard on public.listings;
create trigger listing_review_guard before insert or update of campus_id, slug, title, description, rent_vnd, area,
  approx_lat, approx_lng, deposit_vnd, recurring_vnd, one_time_vnd,
  electricity_unit_vnd, water_unit_vnd, is_demo, photo_ids, amenities on public.listings
for each row execute function public.require_review();

-- Preserve the existing filtered, explicitly projected public interface.
create or replace view public.public_listings with (security_barrier = true) as
select id, campus_id, slug, title, description, rent_vnd, area, approx_lat, approx_lng,
       availability, confirmed_at, expires_at, deposit_vnd, recurring_vnd, one_time_vnd,
       electricity_unit_vnd, water_unit_vnd, is_demo, photo_ids, amenities
from public.listings where review_status = 'approved' and expires_at > now();

create function public.room_search(
  terms_text text default '', area_text text default '', campus uuid default null,
  vacant_only boolean default false, rent_cap integer default null,
  amenity_keys text[] default '{}', radius_m integer default null,
  sort_by text default 'moi', page_no integer default 1
) returns table (listing public.public_listings, distance_m integer)
language sql stable security invoker set search_path = '' as $$
  with search_args as (
    select pg_catalog.regexp_split_to_array(
      pg_catalog.btrim(pg_catalog.replace(pg_catalog.lower(extensions.unaccent(pg_catalog.left(coalesce(terms_text,''),80))), 'đ','d')),
      '[[:space:]]+'
    ) as words,
    pg_catalog.btrim(pg_catalog.replace(pg_catalog.lower(extensions.unaccent(pg_catalog.left(coalesce(area_text,''),60))), 'đ','d')) as area_word
  ), matches as (
    select l as listing,
           extensions.st_distance(p.room_pos, p.campus_pos) as meters,
           l.confirmed_at, l.rent_vnd, l.id
    from public.public_listings l
    join public.campuses c on c.id = l.campus_id
    cross join search_args a
    cross join lateral (select
      extensions.st_setsrid(extensions.st_makepoint(l.approx_lng::float8,l.approx_lat::float8),4326)::extensions.geography as room_pos,
      extensions.st_setsrid(extensions.st_makepoint(c.longitude::float8,c.latitude::float8),4326)::extensions.geography as campus_pos,
      pg_catalog.replace(pg_catalog.lower(extensions.unaccent(l.title || ' ' || l.area || ' ' || l.description)), 'đ','d') as hay,
      pg_catalog.replace(pg_catalog.lower(extensions.unaccent(l.area)), 'đ','d') as area_hay
    ) p
    where (campus is null or l.campus_id = campus)
      and (not coalesce(vacant_only,false) or l.availability = 'available')
      and (rent_cap is null or l.rent_vnd <= rent_cap)
      and l.amenities @> coalesce(amenity_keys,'{}')
      and pg_catalog.strpos(p.area_hay, a.area_word) > 0
      and not exists (
        select 1 from pg_catalog.unnest(a.words) as t(word)
        where t.word <> '' and pg_catalog.strpos(p.hay,t.word) = 0
      )
      and (radius_m is null or extensions.st_dwithin(p.room_pos, p.campus_pos, least(greatest(radius_m,100),30000)))
  )
  select m.listing, pg_catalog.round(m.meters)::integer as distance_m
  from matches m
  order by case when sort_by='gia-tang' then m.rent_vnd end asc nulls last,
           case when sort_by='gan-nhat' then m.meters end asc nulls last,
           m.confirmed_at desc, m.id asc
  limit 13 offset (least(greatest(coalesce(page_no,1),1),200) - 1) * 12
$$;
revoke all on function public.room_search(text,text,uuid,boolean,integer,text[],integer,text,integer) from public;
grant execute on function public.room_search(text,text,uuid,boolean,integer,text[],integer,text,integer) to anon, authenticated;
