import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { JsonLd } from '@/components/seo/JsonLd';
import { Breadcrumbs, type BreadcrumbItem } from '@/components/ui';
import { breadcrumbJsonLd } from '@/lib/seo/jsonLd';
import { cn } from '@/lib/utils/cn';
import { Container } from '../Container';
import styles from './PageHeader.module.scss';

const alignClass = {
  start: undefined,
  center: styles.pageHeaderAlignCenter,
};

export interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Trail from home to the current page (current page last, without href). */
  breadcrumbs?: BreadcrumbItem[];
  /** Extra content under the description (links, chips…). */
  children?: ReactNode;
  align?: 'start' | 'center';
  className?: string;
}

/** Top of an inner page: breadcrumbs (with BreadcrumbList JSON-LD), h1 and intro text. */
export function PageHeader({
  title,
  description,
  breadcrumbs,
  children,
  align = 'start',
  className,
}: PageHeaderProps) {
  const t = useTranslations('breadcrumbs');

  return (
    <header className={cn(styles.pageHeader, alignClass[align], className)}>
      <Container size="xl" className={styles.pageHeaderLayout}>
        {breadcrumbs && breadcrumbs.length > 0 && (
          <>
            <Breadcrumbs items={breadcrumbs} label={t('label')} />
            <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
          </>
        )}
        <h1 className={styles.pageHeaderTitle}>{title}</h1>
        {description && <p className={styles.pageHeaderDescription}>{description}</p>}
        {children}
      </Container>
    </header>
  );
}
