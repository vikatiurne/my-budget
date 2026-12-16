"use client";
import { useState } from "react";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { useAuthContext } from "@/hooks/useAuthContext";
import { usePathname } from "next/navigation";
import { AuthModal } from "../auth/AuthModal";

interface AuthBtnProps {
  locale: string;
}

const AuthBtn: React.FC<AuthBtnProps> = ({ locale }) => {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { isAuth, isLoading, logout } = useAuthContext();
  const { tb, ta } = useAppTranslation();

  if (isLoading) return null;

  const onAuthPage = pathname === `/${locale}/signup` || pathname === `/${locale}/signin`;
  if (onAuthPage) return null;

  if (isAuth) {
    return (
      <button
        onClick={() => logout()}
        className="inline-flex items-center rounded-full px-3 py-2 text-sm font-medium text-primary transition hover:bg-primary/5"
      >
        {tb("logout")}
      </button>
    );
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center rounded-full px-3 py-2 text-sm font-medium text-primary transition hover:bg-primary/5"
      >
        {tb("signIn")}
      </button>
      <AuthModal
        open={open}
        onOpenChange={setOpen}
        contextMessage={ta("defaultAuthMessage")}
      />
    </>
  );
};

export default AuthBtn;
