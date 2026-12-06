import type { NextRequest } from "next/server";
import { sessionClient } from "@/lib/supabase/server";
import { destination } from "@/features/auth/rules";
export async function GET(request: NextRequest) {
  const client = await sessionClient();
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const success =
    client && code && !(await client.auth.exchangeCodeForSession(code)).error;
  const path = success
    ? destination(params.get("next"))
    : "/dang-nhap?xac-nhan=loi";
  return new Response(null, {
    status: 303,
    headers: {
      Location: path,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
