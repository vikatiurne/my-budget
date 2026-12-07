"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
import budgetLogo from "../../../public/images/budgetlogo.png";
import LanguageSwitcher from "../header/LanguageSwitcher";
import { UserMenu } from "../header/UserMenu";
import { AuthModal } from "../auth/AuthModal";
import { useAuthContext } from "@/hooks/useAuthContext";
import { useAppTranslation } from "@/hooks/useAppTranslation";

const Header = ({ locale }: { locale: string }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuth, isLoading, logout, user } = useAuthContext();
  const { tb, tbg, thome, ta } = useAppTranslation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMessage, setAuthMessage] = useState("");

  const handleLanguageChange = (newLanguage: "en" | "uk") => {
    if (locale !== newLanguage) {
      const pathParts = pathname.split("/");
      const pathWithoutLocale = pathParts.slice(2).join("/");
      router.push(`/${newLanguage}/${pathWithoutLocale}`);
    }
  };

  const links = isAuth
    ? [
        { href: `/${locale}`, label: tbg("home") },
        { href: `/${locale}/budgetlist`, label: tbg("budgetList") },
        { href: `/${locale}/trips`, label: thome("trips") },
        { href: `/${locale}/calculator`, label: thome("tripCalculator") },
      ]
    : [{ href: `/${locale}`, label: thome("tripCalculator") }];

  const isActive = (href: string) => pathname === href;
  const closeMenu = () => setIsMenuOpen(false);

  const openAuth = (message: string) => {
    setAuthMessage(message);
    setAuthOpen(true);
  };

  const handleAuth = () => {
    if (isAuth) {
      logout();
    } else {
      openAuth(ta("defaultAuthMessage"));
    }
  };

  return (
    <div className="mx-4 mt-4 sm:mx-6 lg:mx-auto lg:max-w-[1360px] px-4 sm:px-6">
      <header className="rounded-full bg-white px-4 py-2 shadow-lg">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen((open) => !open)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted md:hidden"
            >
              {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link href={`/${locale}`} className="flex items-center gap-2.5">
              <Image
                src={budgetLogo}
                alt="budgetlogo"
                className="h-10 w-10 cursor-pointer"
                title="home"
              />
              <span className="text-base font-bold tracking-tight text-foreground">
                {thome("eyebrow")}
              </span>
            </Link>
          </div>

          <nav
            aria-label="Main navigation"
            className="hidden items-center rounded-full bg-muted/50 p-1 md:flex"
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  isActive(link.href)
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitcher onchange={handleLanguageChange} locale={locale} />
            {!isLoading && (
              isAuth ? (
                <UserMenu user={user} onLogout={logout} />
              ) : (
                <button
                  type="button"
                  onClick={handleAuth}
                  className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-primary transition hover:bg-primary/5"
                >
                  <LogOut className="h-4 w-4 sm:hidden" />
                  <span>{tb("signIn")}</span>
                </button>
              )
            )}
          </div>
        </div>
      </header>

      {isMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-black/20 backdrop-blur-[2px]"
            onClick={closeMenu}
          />
          <div className="absolute left-4 right-4 top-[76px] rounded-3xl border border-border bg-white p-3 shadow-xl">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={closeMenu}
                  className={`rounded-2xl px-4 py-3 text-sm font-medium transition-colors ${
                    isActive(link.href)
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}

      <AuthModal
        open={authOpen}
        onOpenChange={setAuthOpen}
        contextMessage={authMessage || ta("defaultAuthMessage")}
      />
    </div>
  );
};

export default Header;
