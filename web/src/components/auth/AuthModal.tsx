"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import { AxiosError } from "axios";
import { useAuthContext } from "@/hooks/useAuthContext";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/UI/dialog";
import { Input } from "@/components/UI/input";
import { Button } from "@/components/UI/button";
import { login, registration } from "@/utils/api";

interface AuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contextMessage: string;
  redirectTo?: string;
  initialMode?: Mode;
}

type Mode = "signin" | "signup";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.2-.9 2.2-1.9 2.9l3.1 2.4c1.8-1.7 2.8-4.1 2.8-7 0-.7-.1-1.4-.2-2H12z" />
      <path fill="#34A853" d="M12 22c2.6 0 4.8-.9 6.4-2.4l-3.1-2.4c-.9.6-2 .9-3.3.9-2.5 0-4.7-1.7-5.5-4H3.3v2.5C4.9 19.8 8.2 22 12 22z" />
      <path fill="#4A90E2" d="M6.5 14.1c-.2-.6-.3-1.3-.3-2.1s.1-1.4.3-2.1V7.4H3.3A10 10 0 0 0 2.2 12c0 1.6.4 3.1 1.1 4.6l3.2-2.5z" />
      <path fill="#FBBC05" d="M12 5.9c1.4 0 2.7.5 3.7 1.4l2.8-2.8C16.8 2.9 14.6 2 12 2 8.2 2 4.9 4.2 3.3 7.4l3.2 2.5c.8-2.3 3-4 5.5-4z" />
    </svg>
  );
}

export function AuthModal({ open, onOpenChange, contextMessage, redirectTo, initialMode = "signin" }: AuthModalProps) {
  const router = useRouter();
  const { setAuthUser } = useAuthContext();
  const { ta, tb, th } = useAppTranslation();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [isLoadingGoogle, setIsLoadingGoogle] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) setMode(initialMode);
  }, [open, initialMode]);

  function reset() {
    setEmail("");
    setPassword("");
    setError(null);
    setIsPending(false);
    setIsLoadingGoogle(false);
  }

  function handleOpenChange(next: boolean) {
    if (!next) reset();
    onOpenChange(next);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsPending(true);
    try {
      const user = mode === "signin" ? await login(email, password) : await registration({ email, password });
      setAuthUser(user);
      toast.success(ta("welcome"));
      handleOpenChange(false);
      if (redirectTo) router.push(redirectTo);
    } catch (err) {
      const message =
        err instanceof AxiosError && typeof err.response?.data?.message === "string"
          ? err.response.data.message
          : ta("genericError");
      setError(message);
    } finally {
      setIsPending(false);
    }
  }

  async function handleGoogle() {
    setError(null);
    setIsLoadingGoogle(true);
    try {
      await signIn("google", { callbackUrl: window.location.href });
    } catch {
      setIsLoadingGoogle(false);
      toast.error(ta("genericError"));
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:p-7">
        <DialogHeader>
          <DialogTitle>{mode === "signin" ? th("login") : th("registration")}</DialogTitle>
          <DialogDescription>{ta("modalSubtitle")}</DialogDescription>
        </DialogHeader>

        <div className="mb-5 rounded-xl bg-green-50 p-4 text-sm leading-relaxed text-green-900">
          {contextMessage}
        </div>

        <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-muted/70 p-1">
          <button
            type="button"
            onClick={() => setMode("signin")}
            className={`rounded-lg px-3 py-2 text-sm font-medium transition-all ${
              mode === "signin"
                ? "bg-white text-primary shadow-[0_1px_2px_rgba(31,77,63,0.08)] ring-1 ring-primary/20"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tb("signIn")}
          </button>
          <button
            type="button"
            onClick={() => setMode("signup")}
            className={`rounded-lg px-3 py-2 text-sm font-medium transition-all ${
              mode === "signup"
                ? "bg-white text-primary shadow-[0_1px_2px_rgba(31,77,63,0.08)] ring-1 ring-primary/20"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tb("signUp")}
          </button>
        </div>

        <div className="space-y-4">
          <button
            type="button"
            onClick={handleGoogle}
            disabled={isLoadingGoogle}
            className="flex h-11 w-full items-center justify-center gap-3 rounded-xl border border-border bg-white text-sm font-medium text-foreground transition hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoadingGoogle ? (
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-border border-t-primary"
                aria-hidden="true"
              />
            ) : (
              <GoogleIcon />
            )}
            {isLoadingGoogle ? ta("wait") : ta("continueGoogle")}
          </button>

          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            <span>{ta("or")}</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">{ta("emailLabel")}</label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={ta("emailPlaceholder")}
                required
                autoComplete="email"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">{ta("passwordLabel")}</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={ta("passwordPlaceholder")}
                required
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
              />
            </div>

            {error && <p className="rounded-lg bg-[#FBEAE6] px-3 py-2 text-sm text-accent">{error}</p>}

            <Button type="submit" disabled={isPending} className="h-11 w-full rounded-xl">
              {isPending ? ta("wait") : mode === "signin" ? ta("signInSubmit") : ta("signUpSubmit")}
            </Button>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
