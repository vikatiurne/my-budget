import { Card, CardContent, CardHeader } from "@/components/UI/card";

function Block({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-xl bg-[#E9E3D9] ${className}`} />;
}

export function DashboardSkeleton() {
  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-3">
          <Block className="h-10 w-80 max-w-full" />
          <Block className="h-5 w-[420px] max-w-full" />
        </div>
        <Block className="h-12 w-64 rounded-full" />
      </div>

      <div className="mt-8 space-y-6">
        <div className="rounded-3xl bg-primary/90 p-8">
          <div className="flex items-center justify-between gap-4">
            <Block className="h-7 w-56 bg-white/20" />
            <Block className="h-5 w-32 bg-white/20" />
          </div>
          <div className="mt-8 flex items-end gap-8">
            <Block className="h-28 w-64 bg-white/20" />
            <Block className="h-10 w-48 bg-white/20" />
          </div>
          <div className="mt-8 rounded-2xl bg-white p-4">
            <div className="grid gap-3 lg:grid-cols-[140px_210px_1fr_auto]">
              <Block className="h-12 w-full" />
              <Block className="h-12 w-full" />
              <Block className="h-12 w-full" />
              <Block className="h-12 w-32" />
            </div>
          </div>
        </div>

        <Card>
          <CardHeader className="gap-4 border-b border-border pb-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <Block className="h-8 w-56" />
                <Block className="h-4 w-80 max-w-full" />
              </div>
              <Block className="h-10 w-80 max-w-full rounded-full" />
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <Block className="h-[320px] w-full rounded-2xl" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="gap-4 border-b border-border pb-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <Block className="h-8 w-56" />
                <Block className="h-4 w-28" />
              </div>
              <div className="flex gap-3">
                <Block className="h-11 w-64" />
                <Block className="h-11 w-44" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 py-6">
            <Block className="h-14 w-full" />
            <Block className="h-14 w-full" />
            <Block className="h-14 w-full" />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
