'use client';

import { useTranslations } from 'next-intl';
import { CartItem } from '@/components/commerce';
import { Button, buttonStyles, Icon, Skeleton } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { useHydrated } from '@/lib/hooks/useHydrated';
import { useCart } from '../../CartProvider';
import { CartSummary } from '../CartSummary';
import styles from './CartView.module.css';

/** Full cart page: editable lines and the order summary with delivery zone. */
export function CartView() {
  const t = useTranslations('cart');
  const hydrated = useHydrated();
  const { lines, subtotal, zoneId, setZone, updateQuantity, removeItem, clear } = useCart();

  if (!hydrated) {
    return (
      <div className={styles.root} aria-busy="true">
        <div className={styles.lines}>
          {[0, 1].map((index) => (
            <div key={index} className={styles.skeletonLine}>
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
      <div className={styles.empty}>
        <span className={styles.emptyIcon}>
          <Icon name="bag" size="lg" />
        </span>
        <h2 className={styles.emptyTitle}>{t('emptyTitle')}</h2>
        <p className={styles.emptyText}>{t('emptyText')}</p>
        <Link href="/shop" className={buttonStyles({ size: 'lg' })}>
          {t('startShopping')}
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.root}>
      <div>
        <ul className={styles.lines}>
          {lines.map((line) => (
            <li key={line.key} className={styles.line}>
              <CartItem
                variant="full"
                line={line}
                onQuantityChange={(quantity) => updateQuantity(line.key, quantity)}
                onRemove={() => removeItem(line.key)}
              />
            </li>
          ))}
        </ul>
        <div className={styles.lineActions}>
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
        className={styles.summary}
        subtotal={subtotal}
        zoneId={zoneId}
        onZoneChange={setZone}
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
