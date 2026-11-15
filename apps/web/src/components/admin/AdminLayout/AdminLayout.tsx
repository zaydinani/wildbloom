import type { ReactNode } from 'react';
import styles from './AdminLayout.module.scss';

export type AdminLayoutProps = {
  /** Shown beside the content on large screens; hidden below (open it in a drawer instead). */
  sidebar: ReactNode;
  topbar: ReactNode;
  children: ReactNode;
};

/** Dashboard page frame: a sticky sidebar on large screens, a top bar, and the page. */
export function AdminLayout({ sidebar, topbar, children }: AdminLayoutProps) {
  return (
    <div className={styles.adminLayout}>
      <aside className={styles.adminLayoutSidebar}>{sidebar}</aside>
      <div className={styles.adminLayoutBody}>
        {topbar}
        <main id="main" className={styles.adminLayoutMain}>
          {children}
        </main>
      </div>
    </div>
  );
}
