import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/components/ui';
import { cn } from '@/lib/utils/cn';
import styles from './FeatureList.module.css';

export interface FeatureItem {
  icon: IconName;
  title: ReactNode;
  text: ReactNode;
}

export interface FeatureListProps {
  items: FeatureItem[];
  /** `cards` = boxed items, `plain` = icons and text only. */
  variant?: 'cards' | 'plain';
  className?: string;
}

/** Row of selling points (same-day delivery, hand-made…), 1→2→4 columns. */
export function FeatureList({ items, variant = 'plain', className }: FeatureListProps) {
  return (
    <ul className={cn(styles.root, styles[variant], className)}>
      {items.map((item, index) => (
        <li key={index} className={styles.item}>
          <span className={styles.icon}>
            <Icon name={item.icon} size="lg" />
          </span>
          <div className={styles.text}>
            <h3 className={styles.title}>{item.title}</h3>
            <p className={styles.body}>{item.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
