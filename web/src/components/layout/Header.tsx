"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import budgetLogo from "../../../public/images/budgetlogo.png";
import LanguageSwitcher from "../header/LanguageSwitcher";
import { UserMenu } from "../header/UserMenu";
import { AuthModal } from "../auth/AuthModal";
import { MobileMenu, type MobileNavLink } from "./MobileMenu";
import { useAuthContext } from "@/hooks/useAuthContext";
import { useAppTranslation } from "@/hooks/useAppTranslation";

type AuthMode = "signin" | "signup";

let mobileMenuOpen = false;

function readMobileMenuOpen() {
  if (typeof window === "undefined") return false;
  return mobileMenuOpen;
}

function writeMobileMenuOpen(open: boolean) {
  mobileMenuOpen = open;
}

const Header = ({ locale }: { locale: string }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuth, isLoading, logout, user } = useAuthContext();
  const { tb, tbg, th, thome, ta } = useAppTranslation();
  const [isMenuOpen, setIsMenuOpen] = useState(readMobileMenuOpen);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("signin");
  const [authMessage, setAuthMessage] = useState("");

  const handleMenuOpenChange = (open: boolean) => {
    writeMobileMenuOpen(open);
    setIsMenuOpen(open);
  };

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
    : [{ href: `/${locale}`, label: tbg("home") }];

  const mobileLinks: MobileNavLink[] = isAuth
    ? [
        { href: `/${locale}`, label: tbg("home") },
        { href: `/${locale}/calculator`, label: thome("tripCalculator") },
        { href: `/${locale}/budgetlist`, label: th("dashboard") },
        { href: `/${locale}/trips`, label: thome("trips") },
      ]
    : [
        { href: `/${locale}`, label: tbg("home") },
        { href: `/${locale}/calculator`, label: thome("tripCalculator") },
      ];

  const isActive = (href: string) => pathname === href;

  const openAuth = (message: string, mode: AuthMode = "signin") => {
    setAuthMessage(message);
    setAuthMode(mode);
    setAuthOpen(true);
  };

  const handleAuth = () => {
    if (isAuth) {
      logout();
    } else {
      openAuth(ta("defaultAuthMessage"), "signin");
    }
  };

  return (
    <div className="mx-4 mt-4 sm:mx-6 lg:mx-auto lg:max-w-[1360px] px-4 sm:px-6">
      <header className="rounded-full bg-white px-4 py-2 shadow-lg">
        <div className="flex items-center justify-between gap-3">
          <Link
            href={`/${locale}`}
            className="flex min-w-0 items-center gap-2.5"
          >
            <Image
              src={budgetLogo}
              alt="budgetlogo"
              className="h-10 w-10 cursor-pointer"
              title="home"
            />
            <span className="hidden text-base font-bold tracking-tight text-foreground md:inline">
              {thome("eyebrow")}
            </span>
          </Link>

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

          <div className="hidden items-center gap-2 md:flex">
            <LanguageSwitcher onchange={handleLanguageChange} locale={locale} />
            {!isLoading &&
              (isAuth ? (
                <UserMenu user={user} onLogout={logout} />
              ) : (
                <button
                  type="button"
                  onClick={handleAuth}
                  className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-primary transition hover:bg-primary/5"
                >
                  <span>{tb("signIn")}</span>
                </button>
              ))}
          </div>

          <MobileMenu
            open={isMenuOpen}
            onOpenChange={handleMenuOpenChange}
            locale={locale}
            links={mobileLinks}
            isAuth={isAuth}
            isLoading={isLoading}
            isActive={isActive}
            onLanguageChange={handleLanguageChange}
            onSignIn={() => openAuth(ta("defaultAuthMessage"), "signin")}
            onSignUp={() => openAuth(ta("defaultAuthMessage"), "signup")}
            onLogout={logout}
          />
        </div>
      </header>

      <AuthModal
        open={authOpen}
        onOpenChange={setAuthOpen}
        contextMessage={authMessage || ta("defaultAuthMessage")}
        initialMode={authMode}
      />
    </div>
  );
};

export default Header;
