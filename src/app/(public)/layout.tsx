export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="wrap">{children}</div>;
}
