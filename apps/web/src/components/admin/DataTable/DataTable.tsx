import type { ComponentProps, ReactNode } from 'react';
import clsx from 'clsx';
import { Icon, Skeleton, VisuallyHidden } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import styles from './DataTable.module.scss';

type LinkHref = ComponentProps<typeof Link>['href'];

export type DataTableColumn<Row> = {
  key: string;
  header: ReactNode;
  cell: (row: Row) => ReactNode;
  /** Link that sorts by this column (the page builds it, sorting lives in the URL). */
  sortHref?: LinkHref;
  align?: 'start' | 'end';
  /** Hidden on screens narrower than this, to keep tables readable on phones. */
  hideBelow?: 'sm' | 'md' | 'lg';
};

export type DataTableProps<Row> = {
  /** Describes the table for screen readers (visually hidden). */
  caption: string;
  columns: DataTableColumn<Row>[];
  rows: Row[];
  getRowKey: (row: Row) => string;
  /** The column currently sorted, if any. */
  sort?: { key: string; direction: 'asc' | 'desc' };
  /** Shown instead of rows when there are none. */
  emptyState?: ReactNode;
  /** Shows placeholder rows while data loads. */
  loading?: boolean;
  loadingRows?: number;
  /** Translated words for the sort indicator. */
  sortLabels?: { ascending: string; descending: string };
  className?: string;
};

const hideClass = {
  sm: styles.dataTableHideBelowSm,
  md: styles.dataTableHideBelowMd,
  lg: styles.dataTableHideBelowLg,
};

/**
 * A table of records. Sorting and pagination stay in the URL (links), so it
 * works without JavaScript and a filtered list can be shared or reloaded.
 */
export function DataTable<Row>({
  caption,
  columns,
  rows,
  getRowKey,
  sort,
  emptyState,
  loading = false,
  loadingRows = 5,
  sortLabels,
  className,
}: DataTableProps<Row>) {
  const columnClass = (column: DataTableColumn<Row>) =>
    clsx(
      column.align === 'end' && styles.dataTableCellAlignEnd,
      column.hideBelow && hideClass[column.hideBelow],
    );

  if (!loading && rows.length === 0 && emptyState) {
    return <div className={clsx(styles.dataTableEmpty, className)}>{emptyState}</div>;
  }

  return (
    <div className={clsx(styles.dataTable, className)} aria-busy={loading || undefined}>
      <table className={styles.dataTableTable}>
        <caption>
          <VisuallyHidden>{caption}</VisuallyHidden>
        </caption>
        <thead>
          <tr>
            {columns.map((column) => {
              const sorted = sort?.key === column.key ? sort.direction : undefined;
              return (
                <th
                  key={column.key}
                  scope="col"
                  className={clsx(styles.dataTableHeader, columnClass(column))}
                  aria-sort={
                    sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined
                  }
                >
                  {column.sortHref ? (
                    <Link href={column.sortHref} className={styles.dataTableSortLink}>
                      {column.header}
                      <Icon
                        name={sorted === 'asc' ? 'chevronUp' : 'chevronDown'}
                        size="sm"
                        className={clsx(!sorted && styles.dataTableSortIconIsIdle)}
                      />
                      {sorted && sortLabels && (
                        <VisuallyHidden>
                          {sorted === 'asc' ? sortLabels.ascending : sortLabels.descending}
                        </VisuallyHidden>
                      )}
                    </Link>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {loading
            ? Array.from({ length: loadingRows }, (_, index) => (
                <tr key={index}>
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={clsx(styles.dataTableCell, columnClass(column))}
                    >
                      <Skeleton />
                    </td>
                  ))}
                </tr>
              ))
            : rows.map((row) => (
                <tr key={getRowKey(row)} className={styles.dataTableRow}>
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={clsx(styles.dataTableCell, columnClass(column))}
                    >
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>
    </div>
  );
}
