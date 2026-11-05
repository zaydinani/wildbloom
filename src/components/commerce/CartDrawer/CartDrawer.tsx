'use client';

import type { ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Drawer } from '@/components/ui';
import type { Money } from '@/config/types';
import type { CartLine } from '@/lib/cart';
import { formatMoney } from '@/lib/format/money';
import { CartItem } from '../CartItem';
import styles from './CartDrawer.module.scss';

export interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  lines: CartLine[];
  itemCount: number;
  subtotal: Money;
  onQuantityChange: (key: string, quantity: number) => void;
  onRemove: (key: string) => void;
  /** Buttons under the subtotal (view cart, checkout). */
  actions: ReactNode;
  /** Shown when the cart is empty (message + link back to the shop). */
  emptyState: ReactNode;
  /** Small line under the subtotal, e.g. "Delivery calculated at checkout". */
  note?: ReactNode;
}

/** Slide-out cart: lines with quantity controls, subtotal and actions. */
export function CartDrawer({
  open,
  onClose,
  lines,
  itemCount,
  subtotal,
  onQuantityChange,
  onRemove,
  actions,
  emptyState,
  note,
}: CartDrawerProps) {
  const locale = useLocale();
  const t = useTranslations('cart');

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={t('drawerTitle', { count: itemCount })}
      closeLabel={t('close')}
      footer={
        lines.length > 0 ? (
          <div className={styles.cartDrawerFooter}>
            <p className={styles.cartDrawerSubtotal}>
              <span>{t('subtotal')}</span>
              <strong>{formatMoney(subtotal, locale)}</strong>
            </p>
            {note && <p className={styles.cartDrawerNote}>{note}</p>}
            <div className={styles.cartDrawerActions}>{actions}</div>
          </div>
        ) : undefined
      }
    >
      {lines.length > 0 ? (
        <ul className={styles.cartDrawerList}>
          {lines.map((line) => (
            <li key={line.key} className={styles.cartDrawerItem}>
              <CartItem
                line={line}
                onQuantityChange={(quantity) => onQuantityChange(line.key, quantity)}
                onRemove={() => onRemove(line.key)}
                onNavigate={onClose}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className={styles.cartDrawerEmpty}>{emptyState}</div>
      )}
    </Drawer>
  );
}
