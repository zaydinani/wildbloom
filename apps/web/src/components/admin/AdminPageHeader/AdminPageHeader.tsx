import type { ReactNode } from 'react';
import styles from './AdminPageHeader.module.scss';

export type AdminPageHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
  /** Page actions, e.g. "New product". */
  actions?: ReactNode;
};

/** Title row of a dashboard page. */
export function AdminPageHeader({ title, description, actions }: AdminPageHeaderProps) {
  return (
    <div className={styles.adminPageHeader}>
      <div>
        <h1 className={styles.adminPageHeaderTitle}>{title}</h1>
        {description && <p className={styles.adminPageHeaderDescription}>{description}</p>}
      </div>
      {actions && <div className={styles.adminPageHeaderActions}>{actions}</div>}
    </div>
  );
}
