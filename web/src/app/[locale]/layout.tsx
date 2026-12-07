import "./globals.css";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import Header from "@/components/layout/Header";
import AuthProviderWrapper from "@/hoc/AuthProviderWrapper";
import { BackendSessionSync } from "@/components/auth/BackendSessionSync";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-inter",
  display: "swap",
});

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  return (
    <html lang={locale}>
      <body className={`${inter.variable} antialiased`}>
        <QueryProvider>
          <BackendSessionSync />
          <NextIntlClientProvider>
            <AuthProviderWrapper>
              <Header locale={locale} />
              {children}
              <Toaster position="top-right" richColors />
            </AuthProviderWrapper>
          </NextIntlClientProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
