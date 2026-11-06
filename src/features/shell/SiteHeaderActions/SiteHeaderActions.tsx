'use client';

import { useTranslations } from 'next-intl';
import { HeaderIconLink } from '@/components/layout';
import { useCart } from '@/features/cart/components/CartProvider';
import { useWishlist } from '@/features/wishlist/components/WishlistProvider';

/** Wishlist and cart links with live counts. The cart link opens the drawer. */
export function SiteHeaderActions() {
  const t = useTranslations('header');
  const { itemCount, openDrawer } = useCart();
  const { count } = useWishlist();

  return (
    <>
      <HeaderIconLink
        href="/wishlist"
        icon="heart"
        label={t('wishlist', { count })}
        count={count}
      />
      <HeaderIconLink
        href="/cart"
        icon="bag"
        label={t('cart', { count: itemCount })}
        count={itemCount}
        onOpen={openDrawer}
      />
    </>
  );
}
