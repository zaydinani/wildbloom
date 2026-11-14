'use client';

import { useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { localeLabel } from '@/i18n/locales';
import { Link, usePathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import clsx from 'clsx';
import styles from './LanguageSwitcher.module.scss';

const variantClass = {
  compact: undefined,
  full: styles.languageSwitcherVariantFull,
};

export type LanguageSwitcherProps = {
  /** Name of the navigation, when one page shows several switchers. */
  label?: string;
  /** `compact` shows codes (FR · EN), `full` shows names (Français · English). */
  variant?: 'compact' | 'full';
  className?: string;
};

/** Links to the current page in every locale, keeping localized slugs and route params. */
export function LanguageSwitcher({ label, variant = 'compact', className }: LanguageSwitcherProps) {
  const t = useTranslations('languageSwitcher');
  const currentLocale = useLocale();
  const pathname = usePathname();
  // Route params of the current page (e.g. a product slug), minus the locale itself.
  const params = Object.fromEntries(
    Object.entries(useParams()).filter(([key]) => key !== 'locale'),
  );

  return (
    <nav aria-label={label ?? t('label')} className={clsx(variantClass[variant], className)}>
      <ul className={styles.languageSwitcherList}>
        {routing.locales.map((locale) => {
          const isCurrent = locale === currentLocale;
          const { short, long } = localeLabel[locale];
          return (
            <li key={locale}>
              <Link
                // The current route's params always match its pathname.
                // @ts-expect-error -- next-intl can't infer that statically.
                href={{ pathname, params }}
                locale={locale}
                lang={locale}
                hrefLang={locale}
                aria-current={isCurrent ? 'true' : undefined}
                aria-label={variant === 'compact' ? `${short}, ${long}` : undefined}
                className={clsx(
                  styles.languageSwitcherLink,
                  isCurrent && styles.languageSwitcherIsCurrent,
                )}
              >
                {variant === 'compact' ? short : long}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
