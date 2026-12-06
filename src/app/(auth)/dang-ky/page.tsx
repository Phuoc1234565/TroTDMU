import { AuthForm } from "@/features/auth/form";
import { destination } from "@/features/auth/rules";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return (
    <AuthForm
      mode="signup"
      next={destination(params.next)}
      callbackError={params["xac-nhan"] === "loi"}
    />
  );
}
