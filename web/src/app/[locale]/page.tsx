import { HomeContent } from "@/components/HomeContent";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";

export default async function HomePage() {
  return (
    <>
      <ReactQueryDevtools initialIsOpen={false} />
      <HomeContent />
    </>
  );
}
