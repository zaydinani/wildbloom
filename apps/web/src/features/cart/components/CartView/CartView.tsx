'use client';

import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import { CartItem } from '@/components/commerce';
import { Button, buttonStyles, Icon, Skeleton, VisuallyHidden } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { useHydrated } from '@/lib/hooks/useHydrated';
import { useCartReconciliation } from '../../useCartReconciliation';
import { useCart } from '../CartProvider';
import { CartSummary } from '../CartSummary';
import styles from './CartView.module.scss';

/** Full cart page: editable lines and the order summary. */
export function CartView() {
  const t = useTranslations('cart');
  const hydrated = useHydrated();
  const { lines, subtotal, updateQuantity, removeItem, clear } = useCart();
  useCartReconciliation(true);

  if (!hydrated) {
    return (
      <div className={clsx(styles.cartView, styles.cartViewIsLoading)} aria-busy="true">
        <div className={styles.cartViewLines}>
          {[0, 1].map((index) => (
            <div key={index} className={styles.cartViewSkeletonLine}>
              <Skeleton variant="rect" width="7.5rem" height="9rem" />
              <Skeleton lines={3} />
            </div>
          ))}
        </div>
        <Skeleton variant="rect" height="20rem" />
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className={styles.cartViewEmpty}>
        <span className={styles.cartViewEmptyIcon}>
          <Icon name="bag" size="lg" />
        </span>
        <h2 className={styles.cartViewEmptyTitle}>{t('emptyTitle')}</h2>
        <p className={styles.cartViewEmptyText}>{t('emptyText')}</p>
        <Link href="/shop" className={buttonStyles({ size: 'lg' })}>
          {t('startShopping')}
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.cartView}>
      <div>
        <VisuallyHidden as="h2">{t('itemsHeading')}</VisuallyHidden>
        <ul className={styles.cartViewLines}>
          {lines.map((line) => (
            <li key={line.key} className={styles.cartViewLine}>
              <CartItem
                variant="full"
                line={line}
                onQuantityChange={(quantity) => updateQuantity(line.key, quantity)}
                onRemove={() => removeItem(line.key)}
              />
            </li>
          ))}
        </ul>
        <div className={styles.cartViewLineActions}>
          <Link href="/shop" className={buttonStyles({ variant: 'ghost', size: 'sm' })}>
            <Icon name="arrowStart" size="sm" />
            {t('continueShopping')}
          </Link>
          <Button variant="ghost" size="sm" iconStart="trash" onClick={clear}>
            {t('clear')}
          </Button>
        </div>
      </div>

      <CartSummary
        className={styles.cartViewSummary}
        subtotal={subtotal}
        actions={
          <Link href="/checkout" className={buttonStyles({ size: 'lg', fullWidth: true })}>
            {t('checkout')}
            <Icon name="arrowEnd" size="sm" />
          </Link>
        }
      />
    </div>
  );
}
