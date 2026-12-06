import "server-only";
import { sessionClient } from "@/lib/supabase/server";

export type Tenancy = { id: string; contract_code: string; room_label: string; starts_on: string; ends_on: string | null; monthly_rent: number; deposit: number; terms: string };
export type Invoice = { id: string; tenancy_id: string; period: string; due_on: string; rent: number; other_fees: number; electricity_start: number; electricity_end: number; electricity_rate: number; water_start: number; water_end: number; water_rate: number; total_vnd: number; paid_on: string | null };
const tenancyFields = "id,contract_code,room_label,starts_on,ends_on,monthly_rent,deposit,terms";
const invoiceFields = "id,tenancy_id,period,due_on,rent,other_fees,electricity_start,electricity_end,electricity_rate,water_start,water_end,water_rate,total_vnd,paid_on";
export async function rentalRecords(tenantId?: string, includeInvoices = true) {
  const client = await sessionClient();
  if (!client) return null;
  const base = client.from("tenancies").select(tenancyFields).order("starts_on", { ascending: false });
  const { data, error } = await (tenantId ? base.eq("tenant_id", tenantId) : base);
  if (error) return null;
  const contracts = (data ?? []) as Tenancy[];
  if (!includeInvoices || !contracts.length) return { contracts, invoices: [] as Invoice[] };
  const query = client.from("tenant_invoices").select(invoiceFields).order("period", { ascending: false });
  const { data: bills, error: readError } = await (tenantId ? query.in("tenancy_id", contracts.map((contract) => contract.id)) : query);
  if (readError) return null;
  return { contracts, invoices: (bills ?? []) as Invoice[] };
}
