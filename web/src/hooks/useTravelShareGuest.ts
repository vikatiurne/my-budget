"use client";

import { useEffect, useState } from "react";
import { useAuthContext } from "@/hooks/useAuthContext";
import { getLocalTravelGuestId } from "@/utils/travelShareGuest";

interface TravelShareGuest {
  guestId: string;
  ready: boolean;
}

export function useTravelShareGuest(enabled = true): TravelShareGuest {
  const { isAuth, isLoading, userId } = useAuthContext();
  const [localGuestId, setLocalGuestId] = useState("");

  useEffect(() => {
    if (!enabled || isLoading) return;
    if (isAuth) {
      setLocalGuestId("");
      return;
    }
    setLocalGuestId(getLocalTravelGuestId());
  }, [enabled, isAuth, isLoading]);

  if (!enabled) return { guestId: "", ready: true };
  if (isLoading) return { guestId: "", ready: false };
  if (isAuth) return { guestId: userId ?? "", ready: true };

  return { guestId: localGuestId, ready: Boolean(localGuestId) };
}
