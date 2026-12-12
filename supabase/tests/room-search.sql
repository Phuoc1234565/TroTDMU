\set ON_ERROR_STOP on
begin;
insert into auth.users (id) values ('ba010000-0000-4000-8000-000000000001');
insert into public.campuses(id,code,name,latitude,longitude) values
('ba010000-0000-4000-8000-000000000002','GD3-QA','Mốc thử Phú Lợi',10.99,106.66);
insert into public.listings(owner_id,campus_id,slug,title,description,rent_vnd,area,approx_lat,approx_lng,confirmed_at,expires_at,is_demo,amenities)
select 'ba010000-0000-4000-8000-000000000001','ba010000-0000-4000-8000-000000000002',
  'gd3-sql-noise-'||n,'Phòng mẫu JXQ09','Tin mẫu dùng để thử phân trang',3100000,'Khu Nam',
  10.99,106.66,now()-interval '1 day',now()+interval '20 days',true,'{}'
from generate_series(1,53) as s(n);
insert into public.listings(owner_id,campus_id,slug,title,description,rent_vnd,area,approx_lat,approx_lng,availability,confirmed_at,expires_at,is_demo,amenities)
select 'ba010000-0000-4000-8000-000000000001','ba010000-0000-4000-8000-000000000002',
 'gd3-sql-'||variant,'Đẹp GĐ3 JXQ09','Tin mẫu có gác',price,'Khu Phú Lợi',latitude,106.66,
 status::public.room_state,now()-interval '30 days',now()+expiry::interval,true,array['wifi','parking']
from (values ('main',1800000,11.00,'available','20 days'),('rented',1500000,10.99,'rented','20 days'),
 ('far',1900000,11.10,'available','20 days'),('pending',900000,10.99,'available','20 days'),
 ('hidden',800000,10.99,'available','20 days'),('expired',700000,10.99,'available','-1 day')) f(variant,price,latitude,status,expiry);
update public.listings set review_status='approved' where slug like 'gd3-sql-%' and slug not in ('gd3-sql-pending','gd3-sql-hidden');
update public.listings set review_status='hidden' where slug='gd3-sql-hidden';
set local role anon;
do $$
declare ids text[]; d integer; pg1 uuid[]; pg2 uuid[];
begin
  select array_agg((listing).slug), min(distance_m) into ids,d
    from public.room_search('dep jxq09','phu loi','ba010000-0000-4000-8000-000000000002',true,2000000,array['wifi','parking'],2000,'gan-nhat',1);
  if ids is distinct from array['gd3-sql-main'] then raise exception 'accent search, amenities, radius or visibility: %',ids; end if;
  if d not between 1000 and 1200 then raise exception 'unexpected PostGIS distance: %',d; end if;
  select array_agg((listing).slug) into ids
    from public.room_search('đẹp jxq09','Phú Lợi','ba010000-0000-4000-8000-000000000002',false,null,array['wifi'],null,'gia-tang');
  if ids is distinct from array['gd3-sql-rented','gd3-sql-main','gd3-sql-far'] then raise exception 'accented or rent order: %',ids; end if;
  select array_agg((listing).id) into pg1 from (select listing from public.room_search('jxq09', page_no=>1) limit 12) x;
  select array_agg((listing).id) into pg2 from (select listing from public.room_search('jxq09', page_no=>2) limit 12) x;
  if cardinality(pg1) <> 12 or cardinality(pg2) <> 12 or pg1 && pg2 then raise exception 'unstable pagination'; end if;
  if (select count(*) from public.room_search('jxq09',amenity_keys=>array['ac'])) <> 0 then raise exception 'unmatched amenity leaked'; end if;
  if (select count(*) from public.room_search('jxq09',area_text=>'khong ton tai')) <> 0 then raise exception 'area filter failed'; end if;
end $$;
reset role;
-- A content edit to amenities on a published fixture must take it offline again.
update public.listings set amenities=array['wifi'] where slug='gd3-sql-main';
set local role anon;
do $$ begin
  if exists(select 1 from public.room_search('dep jxq09', vacant_only=>true,radius_m=>2000)) then raise exception 'edited room stayed public'; end if;
end $$;
rollback;
