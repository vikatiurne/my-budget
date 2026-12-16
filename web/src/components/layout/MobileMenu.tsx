"use client";

import Image from "next/image";
import Link from "next/link";
import { LogOut, Menu, UserPlus } from "lucide-react";
import budgetLogo from "../../../public/images/budgetlogo.png";
import { Button } from "@/components/UI/button";
import { Separator } from "@/components/UI/separator";
import { Sheet, SheetContent, SheetTrigger } from "@/components/UI/sheet";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { cn } from "@/lib/utils";

export interface MobileNavLink {
  href: string;
  label: string;
}

interface MobileMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locale: string;
  links: MobileNavLink[];
  isAuth: boolean;
  isLoading: boolean;
  isActive: (href: string) => boolean;
  onLanguageChange: (language: "en" | "uk") => void;
  onSignIn: () => void;
  onSignUp: () => void;
  onLogout: () => void;
}

export function MobileMenu({
  open,
  onOpenChange,
  locale,
  links,
  isAuth,
  isLoading,
  isActive,
  onLanguageChange,
  onSignIn,
  onSignUp,
  onLogout,
}: MobileMenuProps) {
  const { tb, th, thome } = useAppTranslation();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={th("menu")}
          aria-expanded={open}
          className="lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>

      <SheetContent side="right" className="w-[66vw] max-w-sm">
        <div className="flex flex-1 flex-col">
          <div className="flex items-center gap-3 pr-8">
            <Image
              src={budgetLogo}
              alt="budgetlogo"
              className="h-10 w-10"
            />
            <span className="text-xl font-bold tracking-tight text-foreground">
              {thome("eyebrow")}
            </span>
          </div>

          <Separator className="my-5" />

          <nav className="flex flex-col gap-4 text-lg">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => onOpenChange(false)}
                className={cn(
                  "block w-full rounded-lg px-3 py-2 transition-colors",
                  isActive(link.href)
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <Separator className="my-5" />

          <div className="mt-auto space-y-4">
            <div className="flex rounded-full bg-muted p-1">
              {(["uk", "en"] as const).map((language) => (
                <button
                  key={language}
                  type="button"
                  onClick={() => {
                    onLanguageChange(language);
                  }}
                  className={cn(
                    "flex-1 rounded-full px-3 py-2 text-sm font-semibold uppercase transition",
                    locale === language
                      ? "bg-white text-primary shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {language}
                </button>
              ))}
            </div>

            {!isLoading &&
              (isAuth ? (
                <Button
                  className="w-full"
                  onClick={() => {
                    onOpenChange(false);
                    onLogout();
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  {tb("logout")}
                </Button>
              ) : (
                <div className="space-y-2">
                  <Button
                    className="w-full"
                    onClick={() => {
                      onOpenChange(false);
                      onSignIn();
                    }}
                  >
                    {tb("signIn")}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      onOpenChange(false);
                      onSignUp();
                    }}
                  >
                    <UserPlus className="h-4 w-4" />
                    {th("createAccount")}
                  </Button>
                </div>
              ))}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
