import NextLink from 'next/link';
import { cn } from '@/lib/utils/cn';
import { Icon } from '../Icon';
import styles from './Pagination.module.css';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  /** URL of a given page (keep the other query params). */
  getHref: (page: number) => string;
  /** Accessible names (translated). */
  labels: {
    nav: string;
    previous: string;
    next: string;
    page: (page: number) => string;
  };
  className?: string;
}

/** Pages to show: first, last, and the current one with its neighbours; `null` = ellipsis. */
function pageItems(current: number, total: number): (number | null)[] {
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
  return sorted.flatMap((page, index) => {
    const previous = sorted[index - 1];
    return previous !== undefined && page - previous > 1 ? [null, page] : [page];
  });
}

/** Link-based pagination (crawlable, works without JS). Hidden when there is a single page. */
export function Pagination({
  currentPage,
  totalPages,
  getHref,
  labels,
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label={labels.nav} className={cn(styles.root, className)}>
      {currentPage > 1 ? (
        <NextLink href={getHref(currentPage - 1)} className={styles.step} rel="prev">
          <Icon name="chevronStart" size="sm" />
          <span className={styles.stepLabel}>{labels.previous}</span>
        </NextLink>
      ) : (
        <span className={cn(styles.step, styles.disabled)} aria-hidden="true">
          <Icon name="chevronStart" size="sm" />
          <span className={styles.stepLabel}>{labels.previous}</span>
        </span>
      )}

      <ol className={styles.pages}>
        {pageItems(currentPage, totalPages).map((page, index) =>
          page === null ? (
            <li key={`gap-${index}`} className={styles.gap} aria-hidden="true">
              …
            </li>
          ) : (
            <li key={page}>
              <NextLink
                href={getHref(page)}
                className={cn(styles.page, page === currentPage && styles.current)}
                aria-current={page === currentPage ? 'page' : undefined}
                aria-label={labels.page(page)}
              >
                {page}
              </NextLink>
            </li>
          ),
        )}
      </ol>

      {currentPage < totalPages ? (
        <NextLink href={getHref(currentPage + 1)} className={styles.step} rel="next">
          <span className={styles.stepLabel}>{labels.next}</span>
          <Icon name="chevronEnd" size="sm" />
        </NextLink>
      ) : (
        <span className={cn(styles.step, styles.disabled)} aria-hidden="true">
          <span className={styles.stepLabel}>{labels.next}</span>
          <Icon name="chevronEnd" size="sm" />
        </span>
      )}
    </nav>
  );
}
