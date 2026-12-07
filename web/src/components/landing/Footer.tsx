'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import budgetLogo from '../../../public/images/budgetlogo.png';
import { Button } from '@/components/UI/button';
import { useAppTranslation } from '@/hooks/useAppTranslation';

export default function Footer({ onCreateAccount }: { onCreateAccount: () => void }) {
  const locale = useLocale();
  const t = useTranslations('Footer');
  const { thome } = useAppTranslation();
  const brand = thome('eyebrow');
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 pt-8 sm:mt-20">
      <div className="mt-6 flex flex-col gap-3 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href={`/${locale}`} className="transition-colors hover:text-foreground">
            {t('home')}
          </Link>
          <Link href={`/${locale}/calculator`} className="transition-colors hover:text-foreground">
            {t('calculator')}
          </Link>
        </nav>
        <p>
          © {year} {brand}. {t('rights')}
        </p>
      </div>
    </footer>
  );
}
