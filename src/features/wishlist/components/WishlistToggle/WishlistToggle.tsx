'use client';

import { useLocale, useTranslations } from 'next-intl';
import { WishlistButton, type WishlistButtonProps } from '@/components/commerce';
import { useToast } from '@/components/ui';
import type { Localized } from '@/i18n/locales';
import { useWishlist } from '../../WishlistProvider';

export interface WishlistToggleProps {
  productId: string;
  productName: Localized;
  variant?: WishlistButtonProps['variant'];
  className?: string;
}

/** WishlistButton connected to the wishlist, with a confirmation toast. */
export function WishlistToggle({
  productId,
  productName,
  variant,
  className,
}: WishlistToggleProps) {
  const locale = useLocale();
  const t = useTranslations('wishlist');
  const { has, toggle } = useWishlist();
  const { toast } = useToast();
  const name = productName[locale];

  return (
    <WishlistButton
      active={has(productId)}
      productName={name}
      variant={variant}
      className={className}
      onToggle={() => {
        const added = toggle(productId);
        toast({
          variant: added ? 'success' : 'info',
          title: added ? t('added') : t('removed'),
          description: name,
          duration: 2500,
        });
      }}
    />
  );
}
