import { Account } from "@/features/auth/account";
export default async function Page({ searchParams }: { searchParams: Promise<{ muc?: string | string[] }> }) {
  const { muc } = await searchParams;
  return <Account area="/tai-khoan" studentView={muc === "chi-phi" || muc === "ho-so" || muc === "hop-dong" || muc === "dien-nuoc" || muc === "hoa-don" ? muc : "phong"} />;
}
