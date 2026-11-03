import type { ReactNode } from 'react';
import styles from './Styleguide.module.css';

/** A titled block of the styleguide, linked from the table of contents by `id`. */
export function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className={styles.sectionTitle}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** A labelled row of examples inside a section. */
export function Row({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className={styles.rowBlock}>
      {label && <p className={styles.rowLabel}>{label}</p>}
      <div className={styles.row}>{children}</div>
    </div>
  );
}
