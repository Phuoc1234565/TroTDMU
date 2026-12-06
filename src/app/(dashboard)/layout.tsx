export const dynamic = "force-dynamic";
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <section className="wrap panel-wrap">{children}</section>;
}
