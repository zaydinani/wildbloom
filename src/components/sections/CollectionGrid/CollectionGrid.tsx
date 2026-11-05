import { Children, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import styles from './CollectionGrid.module.scss';

const columnsClass = {
  3: undefined,
  4: styles.collectionGridColumns4,
};

export interface CollectionGridProps {
  /** Cards; each child becomes a grid cell. */
  children: ReactNode;
  /** Max columns on wide screens. */
  columns?: 3 | 4;
  className?: string;
}

/** Responsive grid for collection / category cards: 1 → 2 → 3/4 columns. */
export function CollectionGrid({ children, columns = 3, className }: CollectionGridProps) {
  return (
    <ul className={cn(styles.collectionGrid, columnsClass[columns], className)}>
      {Children.map(children, (child) => (
        <li>{child}</li>
      ))}
    </ul>
  );
}
