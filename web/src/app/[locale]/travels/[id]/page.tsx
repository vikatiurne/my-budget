import { TravelDetail } from "@/components/travels/TravelDetail";

type Params = Promise<{ id: string | string[] }>;

export default async function TravelDetailPage({
  params,
}: {
  params: Params;
}) {
  const { id } = await params;
  const tripId = Array.isArray(id) ? id[0] : id;
  return <TravelDetail tripId={tripId} />;
}
