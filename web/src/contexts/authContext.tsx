"use client";
import { ErrorResponse, AuthCredentials, AuthUser } from "@/types/types";
import { getCurrentUser, login, logout as logoutRequest, registration } from "@/utils/api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios, { AxiosError } from "axios";
import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useMemo, useState } from "react";

interface AuthContextType {
  isAuth: boolean;
  isLoading: boolean;
  userId: string;
  user: AuthUser | null;
  textErr: string;
  auth: (data: AuthCredentials) => void;
  logout: () => void;
  setErr: (err: string) => void;
  setAuthUser: (user: AuthUser | null) => void;
}

interface AuthProvirerProps {
  children: React.ReactNode;
  typeAuth: "signin" | "signup";
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

export const AuthProvirer: React.FC<AuthProvirerProps> = ({
  children,
  typeAuth,
}) => {
  const [textErr, setTextErr] = useState<string>("");
  const router = useRouter();
  const queryClient = useQueryClient();

  const authQuery = useQuery<AuthUser | null>({
    queryKey: ["auth"],
    queryFn: async () => {
      try {
        return await getCurrentUser();
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          return null;
        }
        throw error;
      }
    },
    retry: false,
  });

  const authMutation = useMutation({
    mutationFn: async (userdata: AuthCredentials) =>
      typeAuth === "signup"
        ? registration(userdata)
        : login(userdata.email, userdata.password),
    onError: (err: AxiosError<ErrorResponse>) => {
      const errPlace = typeAuth === "signup" ? "registration" : "login";
      setTextErr(
        err.response
          ? `Error ${errPlace}: ${err.response.data.message}`
          : `Unable to complete ${errPlace}`
      );
    },
    onSuccess: (user) => {
      queryClient.setQueryData(["auth"], user);
      setTextErr("");
      router.push("/");
    },
  });

  const logoutMutation = useMutation({
    mutationFn: logoutRequest,
    onError: () => setTextErr("Unable to log out. Please try again."),
    onSuccess: () => {
      queryClient.setQueryData(["auth"], null);
      setTextErr("");
      void signOut({ redirect: false }).catch(() => undefined);
      router.push("/signin");
    },
  });

  const auth = useCallback((userdata: AuthCredentials) => {
    authMutation.mutate(userdata);
  }, [authMutation]);

  const logout = useCallback(() => logoutMutation.mutate(), [logoutMutation]);

  const setErr = useCallback((err: string) => setTextErr(err), []);
  const user = authQuery.data ?? null;
  const isAuth = !!user;
  const userId = user?._id ?? "";
  const errorMessage = authQuery.error
    ? "Unable to verify your sign-in session. Please reload the page."
    : textErr;

  const setAuthUser = useCallback((user: AuthUser | null) => {
    queryClient.setQueryData(["auth"], user);
  }, [queryClient]);

  const value = useMemo(
    () => ({
      isAuth,
      isLoading: authQuery.isPending,
      userId,
      user,
      textErr: errorMessage,
      auth,
      logout,
      setErr,
      setAuthUser,
    }),
    [isAuth, authQuery.isPending, userId, user, errorMessage, auth, logout, setErr, setAuthUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
