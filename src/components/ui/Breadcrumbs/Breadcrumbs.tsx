import NextLink from 'next/link';
import { cn } from '@/lib/utils/cn';
import { Icon } from '../Icon';
import styles from './Breadcrumbs.module.css';

export interface BreadcrumbItem {
  label: string;
  /** Omit for the current page (last item). */
  href?: string;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  /** Accessible name of the nav, e.g. "Fil d'Ariane". */
  label: string;
  className?: string;
}

/** Trail of links to parent pages. The last item is marked as the current page. */
export function Breadcrumbs({ items, label, className }: BreadcrumbsProps) {
  return (
    <nav aria-label={label} className={cn(styles.root, className)}>
      <ol className={styles.list}>
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className={styles.item}>
              {item.href && !isLast ? (
                <NextLink href={item.href} className={styles.link}>
                  {item.label}
                </NextLink>
              ) : (
                <span aria-current={isLast ? 'page' : undefined} className={styles.current}>
                  {item.label}
                </span>
              )}
              {!isLast && <Icon name="chevronEnd" size="sm" className={styles.separator} />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
