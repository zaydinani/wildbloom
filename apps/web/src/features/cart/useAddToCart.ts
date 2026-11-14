'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useToast } from '@/components/ui';
import { useCart, type AddToCartInput } from './components/CartProvider';

/** Adds to the cart and confirms with a toast that can open the cart drawer. */
export function useAddToCart() {
  const { addItem, openDrawer } = useCart();
  const { toast } = useToast();
  const locale = useLocale();
  const t = useTranslations('cart');
  const tProduct = useTranslations('product');

  return (input: AddToCartInput) => {
    const line = addItem(input);
    toast({
      variant: 'success',
      title: t('added'),
      description: line.showSize
        ? `${line.name[locale]} · ${tProduct(`sizes.${line.size}`)}`
        : line.name[locale],
      action: { label: t('viewCart'), onClick: openDrawer },
    });
  };
}
