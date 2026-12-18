import { SettlementsPage } from "@/modules/trip-budget/SettlementsPage";

type Params = Promise<{ id: string | string[] }>;

export default async function SettlementsRoutePage({
  params,
}: {
  params: Params;
}) {
  const { id } = await params;
  const tripId = Array.isArray(id) ? id[0] : id;
  return <SettlementsPage tripId={tripId} />;
}
