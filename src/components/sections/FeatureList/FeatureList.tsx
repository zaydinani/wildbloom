import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/components/ui';
import { cn } from '@/lib/utils/cn';
import styles from './FeatureList.module.scss';

const variantClass = {
  cards: styles.featureListVariantCards,
  plain: undefined,
};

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
    <ul className={cn(styles.featureList, variantClass[variant], className)}>
      {items.map((item, index) => (
        <li key={index} className={styles.featureListItem}>
          <span className={styles.featureListIcon}>
            <Icon name={item.icon} size="lg" />
          </span>
          <div className={styles.featureListText}>
            <h3 className={styles.featureListTitle}>{item.title}</h3>
            <p className={styles.featureListBody}>{item.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
