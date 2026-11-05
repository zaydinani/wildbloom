'use client';

import { Skeleton } from '@/components/ui';
import { useHydrated } from '@/lib/hooks/useHydrated';
import { CheckoutView } from '../CheckoutView';
import styles from './Checkout.module.scss';

/**
 * Mounts the checkout only once the saved cart has been read, so the form
 * starts from the real cart (zone, items) and the shop clock, not server defaults.
 */
export function Checkout() {
  const hydrated = useHydrated();

  if (!hydrated) {
    return (
      <div className={styles.checkoutLoading} aria-busy="true">
        <div className={styles.checkoutColumn}>
          <Skeleton height="2rem" />
          <Skeleton variant="rect" height="22rem" />
        </div>
        <Skeleton variant="rect" height="24rem" />
      </div>
    );
  }

  return <CheckoutView />;
}
