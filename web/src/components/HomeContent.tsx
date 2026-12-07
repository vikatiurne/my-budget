"use client";

import { useAuthContext } from "@/hooks/useAuthContext";
import Main from "./Main";
import Landing from "./landing/Landing";

export function HomeContent() {
  const { isAuth, isLoading } = useAuthContext();

  if (isLoading) {
    return (
      <main className="mx-auto w-full max-w-[1360px] px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-4">
          <div className="h-7 w-64 animate-pulse rounded-full bg-muted" />
          <div className="h-12 w-full max-w-2xl animate-pulse rounded-2xl bg-muted" />
          <div className="h-6 w-full max-w-xl animate-pulse rounded-xl bg-muted" />
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <div className="h-11 w-52 animate-pulse rounded-xl bg-muted" />
            <div className="h-11 w-56 animate-pulse rounded-xl bg-muted" />
          </div>
        </div>
      </main>
    );
  }

  return isAuth ? <Main /> : <Landing />;
}
