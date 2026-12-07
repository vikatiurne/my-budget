"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/UI/dialog";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import type { AuthUser } from "@/types/types";

interface UserMenuProps {
  user: AuthUser | null;
  onLogout: () => void;
}

function Avatar({ user, size }: { user: AuthUser; size: "sm" | "lg" }) {
  const className = size === "sm" ? "h-7 w-7" : "h-14 w-14 text-lg";
  if (user.image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={user.image}
        alt={user.name}
        referrerPolicy="no-referrer"
        className={`${className} rounded-full object-cover`}
      />
    );
  }
  return (
    <span
      className={`${className} flex items-center justify-center rounded-full bg-primary/10 font-semibold text-primary`}
    >
      {user.name?.charAt(0)?.toUpperCase() ?? "U"}
    </span>
  );
}

export function UserMenu({ user, onLogout }: UserMenuProps) {
  const { tb, tm } = useAppTranslation();
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!user) return null;

  const handleLogoutClick = () => {
    setOpen(false);
    setConfirmOpen(true);
  };

  const handleConfirm = () => {
    setConfirmOpen(false);
    onLogout();
  };

  return (
    <>
      <button
        type="button"
        aria-label="Account menu"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-full p-1 pr-1 transition hover:bg-muted sm:pr-3"
      >
        <Avatar user={user} size="sm" />
        <span className="hidden max-w-[120px] truncate text-sm font-medium text-foreground sm:inline">
          {user.name}
        </span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="pr-6 text-lg">{user.name}</DialogTitle>
          </DialogHeader>

          <div className="flex items-center gap-4">
            <Avatar user={user} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
              <p className="truncate text-sm text-muted-foreground">{user.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogoutClick}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FBEAE6] px-4 py-2.5 text-sm font-medium text-accent transition hover:bg-[#f7ddd6]"
          >
            <LogOut className="h-4 w-4" />
            {tb("logout")}
          </button>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="pr-6 text-lg">{tm("logoutConfirmTitle")}</DialogTitle>
            <DialogDescription>{tm("logoutConfirmText")}</DialogDescription>
          </DialogHeader>

          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="inline-flex flex-1 items-center justify-center rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted"
            >
              {tb("cancel")}
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent/90"
            >
              <LogOut className="h-4 w-4" />
              {tb("logout")}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
