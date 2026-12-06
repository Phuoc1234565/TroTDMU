"use server";

import { revalidatePath } from "next/cache";
import { currentRole } from "@/features/listings/data";

type State = { error?: string; name?: string };
export async function changeStudentName(_previous: State, form: FormData): Promise<State> {
  const account = await currentRole();
  if (account?.role !== "student") return { error: "Bạn cần đăng nhập bằng tài khoản sinh viên." };
  const name = String(form.get("display_name") ?? "").trim();
  if (name.length > 80) return { error: "Tên hiển thị tối đa 80 ký tự." };
  const saved = await account.client.from("profiles").update({ display_name: name }).eq("id", account.user.id).select("id").maybeSingle();
  if (saved.error || !saved.data) return { error: "Chưa lưu được tên. Bạn thử lại nhé." };
  revalidatePath("/tai-khoan");
  return { name };
}
