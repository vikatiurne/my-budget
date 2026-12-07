"use client";

import React, { useState } from "react";
import Link from "next/link";
import AuthBtn from "./AuthBtn";
import { useAuthContext } from "@/hooks/useAuthContext";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { usePathname } from "next/navigation";

interface NavbarProps {
  locale: string;
}

const Navbar: React.FC<NavbarProps> = ({ locale }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { isAuth } = useAuthContext();
  const { tbg, thome } = useAppTranslation();
  const pathname = usePathname();

  const links = isAuth
    ? [
        { href: `/${locale}`, label: tbg("home") },
        { href: `/${locale}/budgetlist`, label: tbg("budgetList") },
        { href: `/${locale}/trips`, label: thome("trips") },
        { href: `/${locale}/calculator`, label: thome("tripCalculator") },
      ]
    : [{ href: `/${locale}`, label: thome("tripCalculator") }];

  const getLinkClass = (href: string) =>
    pathname === href
      ? "font-bold text-[#daa520] underline"
      : "text-white hover:text-gray-300";

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <nav aria-label="Main navigation" className="flex items-center text-white">
      <div className="md:hidden">
        <button
          type="button"
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMenuOpen}
          onClick={() => setIsMenuOpen((open) => !open)}
          className="focus:outline-none"
        >
          <svg className="h-6 w-6 fill-current" viewBox="0 0 24 24">
            {isMenuOpen ? (
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M18.278 16.864a1 1 0 0 1-1.414 1.414l-4.829-4.828-4.828 4.828a1 1 0 0 1-1.414-1.414l4.828-4.829-4.828-4.828a1 1 0 0 1 1.414-1.414l4.829 4.828 4.828-4.828a1 1 0 1 1 1.414 1.414l-4.828 4.829z"
              />
            ) : (
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M4 5h16a1 1 0 0 1 0 2H4a1 1 0 0 1 0-2zm0 6h16a1 1 0 0 1 0 2H4a1 1 0 0 1 0-2zm0 6h16a1 1 0 0 1 0 2H4a1 1 0 0 1 0-2z"
              />
            )}
          </svg>
        </button>
      </div>

      <div className="hidden items-center space-x-4 md:flex">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`py-1 ${getLinkClass(link.href)}`}
          >
            {link.label}
          </Link>
        ))}
        <AuthBtn locale={locale} />
      </div>

      {isMenuOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/20 backdrop-blur-md"
          onClick={closeMenu}
        >
          <div
            className="absolute right-0 top-1 flex h-full flex-col bg-teal-700 px-4 py-2 md:hidden"
            onClick={(event) => event.stopPropagation()}
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeMenu}
                className="mb-2"
              >
                {link.label}
              </Link>
            ))}
            <AuthBtn locale={locale} />
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
