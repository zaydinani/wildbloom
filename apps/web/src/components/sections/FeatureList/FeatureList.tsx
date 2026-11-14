import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/components/ui';
import clsx from 'clsx';
import styles from './FeatureList.module.scss';

const variantClass = {
  cards: styles.featureListVariantCards,
  plain: undefined,
};

const columnsClass = {
  3: styles.featureListColumns3,
  4: undefined,
};

export interface FeatureItem {
  icon: IconName;
  title: ReactNode;
  text: ReactNode;
}

export type FeatureListProps = {
  /** Columns on wide screens. Use 3 for three items, so the row has no gap. */
  columns?: 3 | 4;
  /** Set to 2 when the list has no section title above it. */
  headingLevel?: 2 | 3;
  items: FeatureItem[];
  /** `cards` = boxed items, `plain` = icons and text only. */
  variant?: 'cards' | 'plain';
  className?: string;
};

/** Row of selling points (same-day delivery, hand-made…), 1→2→4 columns. */
export function FeatureList({
  items,
  variant = 'plain',
  columns = 4,
  headingLevel = 3,
  className,
}: FeatureListProps) {
  const Heading = `h${headingLevel}` as const;

  return (
    <ul
      className={clsx(styles.featureList, variantClass[variant], columnsClass[columns], className)}
    >
      {items.map((item, index) => (
        <li key={index} className={styles.featureListItem}>
          <span className={styles.featureListIcon}>
            <Icon name={item.icon} size="lg" />
          </span>
          <div className={styles.featureListText}>
            <Heading className={styles.featureListTitle}>{item.title}</Heading>
            <p className={styles.featureListBody}>{item.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
