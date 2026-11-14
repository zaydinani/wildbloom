'use client';

import { useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useToast } from '@/components/ui';
import type { Locale } from '@/i18n/locales';
import { useHydrated } from '@/lib/hooks/useHydrated';
import { useDataSource } from '@/lib/siteConfig/SiteConfigProvider';
import { revalidateCart } from '../checkout/revalidateCart';
import { useCart } from './components/CartProvider';

/**
 * API mode: when the cart is shown (drawer opened, cart page), check its lines
 * against the API. Sold-out or removed items are dropped and changed prices
 * updated, with a toast saying so. Mock mode keeps the original behaviour
 * (prices are re-checked at checkout only).
 */
export function useCartReconciliation(active: boolean) {
  const priceSource = useDataSource();
  const hydrated = useHydrated();
  const locale = useLocale() as Locale;
  const t = useTranslations('checkout.notice');
  const { toast } = useToast();
  const { lines, replaceLines } = useCart();

  useEffect(() => {
    if (!active || !hydrated || priceSource.dataSource !== 'api' || lines.length === 0) return;
    let cancelled = false;
    revalidateCart(lines, priceSource)
      .then((result) => {
        if (cancelled || (!result.pricesChanged && result.removed.length === 0)) return;
        replaceLines(result.lines);
        const names = result.removed.map((line) => line.name[locale]).join(', ');
        toast({
          variant: 'warning',
          title: names ? t('removedTitle') : t('pricesTitle'),
          description: names ? t('removedText', { names }) : t('pricesText'),
        });
      })
      .catch(() => {
        // Offline or API down: checkout checks again before ordering.
      });
    return () => {
      cancelled = true;
    };
    // Only when the cart is shown, not on every quantity change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, hydrated]);
}
