'use client';

import { buttonStyles } from '@/components/ui';
import { ErrorView } from '@/features/shell/ErrorView';
import { defaultLocale, locales, type Locale } from '@/i18n/locales';
import { localizedPath } from '@/i18n/paths';
import en from '@/messages/en.json';
import fr from '@/messages/fr.json';
import { fontVariables } from '@/styles/fonts';
import '@/styles/tokens.css';
import '@/styles/globals.css';

const messages: Record<Locale, typeof fr> = { fr, en };

/**
 * Last resort, when the root layout itself fails. It replaces the whole document,
 * so translations and the locale have to be worked out here without their providers.
 */
export default function GlobalError({ reset }: { reset: () => void }) {
  const firstSegment = typeof window === 'undefined' ? '' : window.location.pathname.split('/')[1];
  const locale = locales.find((candidate) => candidate === firstSegment) ?? defaultLocale;
  const t = messages[locale].errors;

  return (
    <html lang={locale} className={fontVariables}>
      <body>
        <main>
          <ErrorView
            title={t.title}
            text={t.text}
            retryLabel={t.retry}
            onRetry={reset}
            homeLink={
              <a
                href={localizedPath('/', locale)}
                className={buttonStyles({ variant: 'outline', size: 'lg' })}
              >
                {t.home}
              </a>
            }
          />
        </main>
      </body>
    </html>
  );
}
