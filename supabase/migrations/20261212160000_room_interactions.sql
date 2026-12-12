create table public.room_favorites (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id,listing_id)
);
create table public.room_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  reason text not null check(reason in ('unavailable','incorrect','unsafe','other')),
  detail text not null default '' check(length(detail)<=350),
  status text not null default 'open' check(status in ('open','resolved','dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique(reporter_id,listing_id)
);
create index room_reports_queue_idx on public.room_reports(status,created_at);
alter table public.room_favorites enable row level security;
alter table public.room_reports enable row level security;
revoke all on public.room_favorites, public.room_reports from public, anon, authenticated;
grant select (user_id,listing_id,created_at),insert(listing_id),delete on public.room_favorites to authenticated;
grant select(id,listing_id,reason,detail,status,created_at,resolved_at),insert(listing_id,reason,detail),update(status,resolved_at) on public.room_reports to authenticated;
create policy favorite_read on public.room_favorites for select to authenticated using(user_id=(select auth.uid()));
create policy favorite_add on public.room_favorites for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.public_listings l where l.id=listing_id));
create policy favorite_remove on public.room_favorites for delete to authenticated using(user_id=(select auth.uid()));
create policy report_read_admin on public.room_reports for select to authenticated using((select public.my_role())='admin');
create policy report_edit_admin on public.room_reports for update to authenticated using((select public.my_role())='admin' and status='open')
  with check((select public.my_role())='admin' and status in ('resolved','dismissed') and resolved_at is not null);
create policy report_add on public.room_reports for insert to authenticated with check(
  reporter_id=(select auth.uid()) and exists(select 1 from public.public_listings l where l.id=listing_id)
);

create schema if not exists private;
revoke all on schema private from public,anon,authenticated;
create table private.room_contacts (
  listing_id uuid primary key references public.listings(id) on delete cascade,
  phone text not null check(phone ~ '^\+?[0-9]{9,15}$')
);
create table private.contact_limits (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  window_start timestamptz not null,
  views integer not null check(views between 1 and 5)
);
alter table private.room_contacts enable row level security;
alter table private.contact_limits enable row level security;
revoke all on private.room_contacts, private.contact_limits from public,anon,authenticated;

-- These are narrow wrappers: private contact storage is never exposed in the Data API.
create function public.set_room_contact(room uuid, new_phone text) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid();
begin
  if actor is null or not exists(select 1 from public.listings l join public.profiles p on p.id=l.owner_id
    where l.id=room and l.owner_id=actor and p.role='landlord') then return false; end if;
  if new_phone is null then
    delete from private.room_contacts where listing_id=room;
  elsif new_phone ~ '^\+?[0-9]{9,15}$' then
    insert into private.room_contacts(listing_id,phone) values(room,new_phone)
      on conflict(listing_id) do update set phone=excluded.phone;
  else return false;
  end if;
  return true;
end $$;
create function public.reveal_room_contact(room uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid(); answer text; used integer; t timestamptz := clock_timestamp();
begin
  if actor is null or not exists(select 1 from public.profiles p where p.id=actor) then return jsonb_build_object('status','signin'); end if;
  select c.phone into answer from private.room_contacts c join public.listings l on l.id=c.listing_id
   where c.listing_id=room and l.review_status='approved' and l.expires_at>now() and l.availability='available' and not l.is_demo;
  if answer is null then return jsonb_build_object('status','unavailable'); end if;
  insert into private.contact_limits as lim(user_id,window_start,views) values(actor,t,1)
   on conflict(user_id) do update
    set window_start=case when lim.window_start<=t-interval '1 minute' then t else lim.window_start end,
        views=case when lim.window_start<=t-interval '1 minute' then 1 else lim.views+1 end
    where lim.window_start<=t-interval '1 minute' or lim.views<5
    returning lim.views into used;
  if used is null then return jsonb_build_object('status','limited'); end if;
  return jsonb_build_object('status','ok','phone',answer);
end $$;
revoke all on function public.set_room_contact(uuid,text),public.reveal_room_contact(uuid) from public,anon,authenticated;
grant execute on function public.set_room_contact(uuid,text),public.reveal_room_contact(uuid) to authenticated;
