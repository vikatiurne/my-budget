import { PublicTravelShare } from "@/components/travels/PublicTravelShare";

type Params = Promise<{ token: string | string[] }>;

export default async function SharedTravelPage({
  params,
}: {
  params: Params;
}) {
  const { token } = await params;
  const shareToken = Array.isArray(token) ? token[0] : token;
  return <PublicTravelShare token={shareToken} />;
}
