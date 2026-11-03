'use client';

import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import { lineTotal, type CartLine } from '@/lib/cart';
import { formatMoney } from '@/lib/format/money';
import { cn } from '@/lib/utils/cn';
import styles from './OrderLineList.module.css';

export interface OrderLineListProps {
  lines: CartLine[];
  className?: string;
}

/** Read-only list of ordered items (checkout summary, confirmation). */
export function OrderLineList({ lines, className }: OrderLineListProps) {
  const locale = useLocale();
  const t = useTranslations('product');

  return (
    <ul className={cn(styles.root, className)}>
      {lines.map((line) => (
        <li key={line.key} className={styles.line}>
          <div className={styles.thumb}>
            {line.image.src && (
              <Image src={line.image.src} alt={line.image.alt[locale]} fill sizes="56px" />
            )}
            <span className={styles.quantity} aria-hidden="true">
              {line.quantity}
            </span>
          </div>
          <div className={styles.info}>
            <p className={styles.name}>
              <span className={styles.srOnly}>{line.quantity} × </span>
              {line.name[locale]}
            </p>
            <p className={styles.details}>
              {[
                line.showSize ? t(`sizes.${line.size}`) : null,
                ...line.addOns.map((addOn) => `+ ${addOn.name[locale]}`),
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          <p className={styles.total}>{formatMoney(lineTotal(line), locale)}</p>
        </li>
      ))}
    </ul>
  );
}
