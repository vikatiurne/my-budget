"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { syncBackendSession } from "@/utils/api";

export function BackendSessionSync() {
  const queryClient = useQueryClient();
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;

    syncBackendSession()
      .then((user) => {
        queryClient.setQueryData(["auth"], user);
        return queryClient.invalidateQueries({ queryKey: ["auth"] });
      })
      .catch((error: unknown) => {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          return;
        }
      });
  }, [queryClient]);

  return null;
}
