"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentRole } from "@/features/listings/data";

const route = "/admin/nguoi-thue";
const uuid = z.uuid();
const date = z.iso.date();
const amount = (max: number) => z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(0).max(max));
const vnd = amount(100000000);
const meter = amount(10000000);
const rate = amount(1000000);
const codes = z.string().trim().min(1).max(60);
const nullableDate = z.union([date, z.literal("").transform(() => null)]);
const lease = z.object({
  tenant_id: uuid, contract_code: codes, room_label: z.string().trim().min(1).max(120),
  starts_on: date, ends_on: nullableDate, monthly_rent: vnd, deposit: vnd, terms: z.string().trim().max(4000),
}).refine((v) => !v.ends_on || v.starts_on <= v.ends_on);
const bill = z.object({
  tenancy_id: uuid, period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).transform((v) => v + "-01"),
  due_on: date, rent: vnd, other_fees: vnd,
  electricity_start: meter, electricity_end: meter, electricity_rate: rate,
  water_start: meter, water_end: meter, water_rate: rate,
}).refine((v) => v.due_on >= v.period && v.electricity_end >= v.electricity_start && v.water_end >= v.water_start);
const payment = z.object({ id: uuid, paid_on: date });

function finish(result: "ok" | "invalid" | "failed"): never {
  if (result === "ok") { revalidatePath("/tai-khoan"); revalidatePath(route); }
  redirect(route + "?state=" + result);
}
async function adminClient() {
  const actor = await currentRole();
  if (!actor || actor.role !== "admin") redirect("/admin");
  return actor.client;
}
export async function addTenancy(form: FormData) {
  const client = await adminClient();
  const data = lease.safeParse(Object.fromEntries(form));
  if (!data.success) finish("invalid");
  const { error } = await client.from("tenancies").insert(data.data);
  finish(error ? "failed" : "ok");
}
export async function addTenantInvoice(form: FormData) {
  const client = await adminClient();
  const data = bill.safeParse(Object.fromEntries(form));
  if (!data.success) finish("invalid");
  const { error } = await client.from("tenant_invoices").insert(data.data);
  finish(error ? "failed" : "ok");
}
export async function recordPaid(form: FormData) {
  const client = await adminClient();
  const data = payment.safeParse(Object.fromEntries(form));
  if (!data.success) finish("invalid");
  const { data: changed, error } = await client.from("tenant_invoices").update({ paid_on: data.data.paid_on }).eq("id", data.data.id).is("paid_on", null).select("id").maybeSingle();
  finish(error || !changed ? "failed" : "ok");
}
