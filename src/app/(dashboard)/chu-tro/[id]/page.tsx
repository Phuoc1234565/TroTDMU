import { EditListing } from "@/features/listings/dashboard";
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ notice?: string }> }) {
  return <EditListing id={(await params).id} searchParams={searchParams}/>;
}
