\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('ba020000-0000-4000-8000-000000000001'),('ba020000-0000-4000-8000-000000000002'),('ba020000-0000-4000-8000-000000000003'),('ba020000-0000-4000-8000-000000000004');
update public.profiles set role='landlord' where id='ba020000-0000-4000-8000-000000000001';
update public.profiles set role='admin' where id='ba020000-0000-4000-8000-000000000004';
insert into public.campuses(id,code,name,latitude,longitude) values ('ba020000-0000-4000-8000-000000000005','GD4-QA','Mốc thử',10.99,106.66);
insert into public.listings(id,owner_id,campus_id,slug,title,description,rent_vnd,area,approx_lat,approx_lng) values
('ba020000-0000-4000-8000-000000000006','ba020000-0000-4000-8000-000000000001','ba020000-0000-4000-8000-000000000005','gd4-sql-visible','Phòng giả lập','Tin chỉ để thử chức năng',1900000,'Khu giả lập',10.99,106.66),
('ba020000-0000-4000-8000-000000000007','ba020000-0000-4000-8000-000000000001','ba020000-0000-4000-8000-000000000005','gd4-sql-pending','Phòng giả lập chưa duyệt','Tin chỉ để thử chức năng',1900000,'Khu giả lập',10.99,106.66);
update public.listings set review_status='approved' where slug='gd4-sql-visible';
do $$ begin
 if has_function_privilege('anon','public.reveal_room_contact(uuid)','execute') or
    has_schema_privilege('authenticated','private','usage') then raise exception 'private contact exposed'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','ba020000-0000-4000-8000-000000000001',true);
do $$ begin
 if not public.set_room_contact('ba020000-0000-4000-8000-000000000006','+84000000000') then raise exception 'owner cannot set contact'; end if;
 if not public.set_room_contact('ba020000-0000-4000-8000-000000000007','+84000000000') then raise exception 'owner cannot set draft contact'; end if;
end $$;
select set_config('request.jwt.claim.sub','ba020000-0000-4000-8000-000000000002',true);
insert into public.room_favorites(listing_id) values ('ba020000-0000-4000-8000-000000000006');
insert into public.room_reports(listing_id,reason,detail) values ('ba020000-0000-4000-8000-000000000006','incorrect','Ghi chú chỉ quản trị đọc');
do $$
declare tries integer; answer jsonb;
begin
 if public.set_room_contact('ba020000-0000-4000-8000-000000000006','+84011111111') then raise exception 'nonowner sets phone'; end if;
 if (select count(id) from public.room_reports) <> 0 then raise exception 'student sees report queue'; end if;
 begin
  insert into public.room_reports(listing_id,reason) values ('ba020000-0000-4000-8000-000000000006','other');
  raise exception 'duplicate report inserted';
 exception when unique_violation then null;
 end;
 begin
  insert into public.room_favorites(listing_id) values ('ba020000-0000-4000-8000-000000000007');
  raise exception 'saved unpublished item';
 exception when insufficient_privilege then null;
 end;
 if public.reveal_room_contact('ba020000-0000-4000-8000-000000000007')->>'status'<>'unavailable' then raise exception 'pending contact visible'; end if;
 for tries in 1..5 loop
  answer:=public.reveal_room_contact('ba020000-0000-4000-8000-000000000006');
  if answer->>'phone' is distinct from '+84000000000' then raise exception 'failed authorized contact test'; end if;
 end loop;
 if public.reveal_room_contact('ba020000-0000-4000-8000-000000000006')->>'status'<>'limited' then raise exception 'quota failed'; end if;
end $$;
select set_config('request.jwt.claim.sub','ba020000-0000-4000-8000-000000000003',true);
do $$ begin
 if exists(select listing_id from public.room_favorites) then raise exception 'other account sees favorites'; end if;
end $$;
select set_config('request.jwt.claim.sub','ba020000-0000-4000-8000-000000000004',true);
update public.room_reports set status='resolved',resolved_at=now() where listing_id='ba020000-0000-4000-8000-000000000006';
do $$ begin
 if (select count(id) from public.room_reports where status='resolved')<>1 then raise exception 'admin cannot resolve report'; end if;
 if not exists(select 1 from public.public_listings where slug='gd4-sql-visible') then raise exception 'report auto-hid listing'; end if;
end $$;
reset role;
update public.listings set review_status='hidden' where slug='gd4-sql-visible';
set local role authenticated;
select set_config('request.jwt.claim.sub','ba020000-0000-4000-8000-000000000003',true);
do $$ begin
 if public.reveal_room_contact('ba020000-0000-4000-8000-000000000006')->>'status'<>'unavailable' then raise exception 'hidden contact visible'; end if;
end $$;
rollback;
