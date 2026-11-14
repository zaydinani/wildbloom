import NextLink from 'next/link';
import clsx from 'clsx';
import { Icon } from '../Icon';
import styles from './Pagination.module.scss';

export type PaginationProps = {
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
};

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
    <nav aria-label={labels.nav} className={clsx(styles.pagination, className)}>
      {currentPage > 1 ? (
        <NextLink
          href={getHref(currentPage - 1)}
          className={styles.paginationStep}
          rel="prev"
          aria-label={labels.previous}
        >
          <Icon name="chevronStart" size="sm" />
          <span className={styles.paginationStepLabel}>{labels.previous}</span>
        </NextLink>
      ) : (
        <span
          className={clsx(styles.paginationStep, styles.paginationIsDisabled)}
          aria-hidden="true"
          aria-disabled="true"
        >
          <Icon name="chevronStart" size="sm" />
          <span className={styles.paginationStepLabel}>{labels.previous}</span>
        </span>
      )}

      <ol className={styles.paginationPages}>
        {pageItems(currentPage, totalPages).map((page, index) =>
          page === null ? (
            <li key={`gap-${index}`} className={styles.paginationGap} aria-hidden="true">
              …
            </li>
          ) : (
            <li key={page}>
              <NextLink
                href={getHref(page)}
                className={clsx(
                  styles.paginationPage,
                  page === currentPage && styles.paginationIsCurrent,
                )}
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
        <NextLink
          href={getHref(currentPage + 1)}
          className={styles.paginationStep}
          rel="next"
          aria-label={labels.next}
        >
          <span className={styles.paginationStepLabel}>{labels.next}</span>
          <Icon name="chevronEnd" size="sm" />
        </NextLink>
      ) : (
        <span
          className={clsx(styles.paginationStep, styles.paginationIsDisabled)}
          aria-hidden="true"
          aria-disabled="true"
        >
          <span className={styles.paginationStepLabel}>{labels.next}</span>
          <Icon name="chevronEnd" size="sm" />
        </span>
      )}
    </nav>
  );
}
