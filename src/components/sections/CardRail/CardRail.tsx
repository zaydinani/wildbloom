import { Children, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import styles from './CardRail.module.scss';

const itemSizeClass = {
  sm: styles.cardRailSizeSm,
  md: styles.cardRailSizeMd,
};

export interface CardRailProps {
  /** Cards; each child becomes one snap item. */
  children: ReactNode;
  /** Accessible name of the list. */
  label?: string;
  /** Item width: sm ≈ 12rem, md ≈ 16rem. */
  itemSize?: 'sm' | 'md';
  className?: string;
}

/** Horizontally scrolling row of cards with scroll-snap, bleeding into the page gutter. */
export function CardRail({ children, label, itemSize = 'md', className }: CardRailProps) {
  return (
    <ul className={cn(styles.cardRail, itemSizeClass[itemSize], className)} aria-label={label}>
      {Children.map(children, (child) => (
        <li className={styles.cardRailItem}>{child}</li>
      ))}
    </ul>
  );
}
