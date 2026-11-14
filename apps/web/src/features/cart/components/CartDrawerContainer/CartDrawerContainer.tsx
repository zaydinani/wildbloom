'use client';

import { useLocale, useTranslations } from 'next-intl';
import { CartDrawer } from '@/components/commerce';
import { buttonStyles, Icon } from '@/components/ui';
import { deliveryPriceValues } from '@/features/delivery/deliveryPrice';
import type { Locale } from '@/i18n/locales';
import { Link } from '@/i18n/navigation';
import { useSiteConfig } from '@/lib/siteConfig/SiteConfigProvider';
import { useCartReconciliation } from '../../useCartReconciliation';
import { useCart } from '../CartProvider';
import styles from './CartDrawerContainer.module.scss';

/** The site-wide cart drawer, connected to the cart. Mounted once in the layout. */
export function CartDrawerContainer() {
  const locale = useLocale() as Locale;
  const t = useTranslations('cart');
  const tDelivery = useTranslations('delivery');
  const { delivery } = useSiteConfig();
  const { lines, itemCount, subtotal, updateQuantity, removeItem, isDrawerOpen, closeDrawer } =
    useCart();
  useCartReconciliation(isDrawerOpen);

  return (
    <CartDrawer
      open={isDrawerOpen}
      onClose={closeDrawer}
      lines={lines}
      itemCount={itemCount}
      subtotal={subtotal}
      onQuantityChange={updateQuantity}
      onRemove={removeItem}
      note={t('deliveryNote', {
        city: delivery.city[locale],
        price: tDelivery('price', deliveryPriceValues(locale, delivery)),
      })}
      actions={
        <>
          <Link
            href="/checkout"
            className={buttonStyles({ size: 'lg', fullWidth: true })}
            onClick={closeDrawer}
          >
            {t('checkout')}
          </Link>
          <Link
            href="/cart"
            className={buttonStyles({ variant: 'outline', fullWidth: true })}
            onClick={closeDrawer}
          >
            {t('viewCart')}
          </Link>
        </>
      }
      emptyState={
        <>
          <span className={styles.cartDrawerContainerEmptyIcon}>
            <Icon name="bag" size="lg" />
          </span>
          <p className={styles.cartDrawerContainerEmptyTitle}>{t('emptyTitle')}</p>
          <p className={styles.cartDrawerContainerEmptyText}>{t('emptyText')}</p>
          <Link href="/shop" className={buttonStyles()} onClick={closeDrawer}>
            {t('startShopping')}
          </Link>
        </>
      }
    />
  );
}
