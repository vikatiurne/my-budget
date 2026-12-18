import { SettlementsPage } from "@/modules/trip-budget/SettlementsPage";

type Params = Promise<{ id: string | string[] }>;

export default async function SettlementsRoutePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab } = await searchParams;
  const tripId = Array.isArray(id) ? id[0] : id;
  return <SettlementsPage tripId={tripId} initialTab={tab ?? undefined} />;
}
