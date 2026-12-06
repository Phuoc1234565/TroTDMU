create table public.tenancies (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.profiles(id),
  contract_code text not null unique check (length(contract_code) between 1 and 60),
  room_label text not null check (length(room_label) between 1 and 120),
  starts_on date not null,
  ends_on date check (ends_on >= starts_on),
  monthly_rent integer not null check (monthly_rent between 0 and 100000000),
  deposit integer not null check (deposit between 0 and 100000000),
  terms text not null default '' check (length(terms) <= 4000),
  created_at timestamptz not null default now()
);
create index tenancies_tenant_idx on public.tenancies(tenant_id, starts_on desc);
create table public.tenant_invoices (
  id uuid primary key default gen_random_uuid(),
  tenancy_id uuid not null references public.tenancies(id),
  period date not null check (extract(day from period) = 1),
  due_on date not null check (due_on >= period),
  rent integer not null check (rent between 0 and 100000000),
  other_fees integer not null default 0 check (other_fees between 0 and 100000000),
  electricity_start integer not null check (electricity_start between 0 and 10000000),
  electricity_end integer not null check (electricity_end between electricity_start and 10000000),
  electricity_rate integer not null check (electricity_rate between 0 and 1000000),
  water_start integer not null check (water_start between 0 and 10000000),
  water_end integer not null check (water_end between water_start and 10000000),
  water_rate integer not null check (water_rate between 0 and 1000000),
  total_vnd bigint generated always as (
    rent + other_fees + (electricity_end::bigint - electricity_start)*electricity_rate
    + (water_end::bigint - water_start)*water_rate
  ) stored,
  paid_on date,
  unique (tenancy_id, period)
);
alter table public.tenancies enable row level security;
alter table public.tenant_invoices enable row level security;
revoke all on public.tenancies, public.tenant_invoices from public, anon, authenticated;
grant select, insert on public.tenancies, public.tenant_invoices to authenticated;
grant update (paid_on) on public.tenant_invoices to authenticated;
create policy tenancies_read on public.tenancies for select to authenticated
  using (tenant_id = (select auth.uid()) or (select public.my_role()) = 'admin');
create policy tenancies_insert on public.tenancies for insert to authenticated
  with check ((select public.my_role()) = 'admin');
create policy tenant_invoices_read on public.tenant_invoices for select to authenticated
  using (exists (select 1 from public.tenancies t where t.id = tenancy_id));
create policy tenant_invoices_insert on public.tenant_invoices for insert to authenticated
  with check ((select public.my_role()) = 'admin');
create policy tenant_invoices_mark_paid on public.tenant_invoices for update to authenticated
  using ((select public.my_role()) = 'admin') with check ((select public.my_role()) = 'admin');
