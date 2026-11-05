import type { ReactNode } from 'react';
import type { Product } from '@/lib/data/types';
import { cn } from '@/lib/utils/cn';
import { ProductCard } from '../ProductCard';
import styles from './ProductGrid.module.scss';

const columnsClass = {
  3: undefined,
  4: styles.productGridColumns4,
};

export interface ProductGridProps {
  products: Product[];
  /** Per-card slot on the image (e.g. a wishlist button). */
  renderAction?: (product: Product) => ReactNode;
  /** Per-card slot under the price (e.g. an add-to-cart button). */
  renderFooter?: (product: Product) => ReactNode;
  /** How many leading images load eagerly. */
  priorityCount?: number;
  /** Max columns on wide screens. */
  columns?: 3 | 4;
  headingLevel?: 2 | 3;
  className?: string;
}

/** Responsive grid of product cards: 2 columns on phones, up to `columns` on desktop. */
export function ProductGrid({
  products,
  renderAction,
  renderFooter,
  priorityCount = 0,
  columns = 4,
  headingLevel = 3,
  className,
}: ProductGridProps) {
  return (
    <ul className={cn(styles.productGrid, columnsClass[columns], className)}>
      {products.map((product, index) => (
        <li key={product.id}>
          <ProductCard
            product={product}
            action={renderAction?.(product)}
            footer={renderFooter?.(product)}
            priority={index < priorityCount}
            headingLevel={headingLevel}
          />
        </li>
      ))}
    </ul>
  );
}
