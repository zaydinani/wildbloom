import type { ReactNode } from 'react';
import styles from './Styleguide.module.scss';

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
    <section id={id} className={styles.styleguideSection} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className={styles.styleguideSectionTitle}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** A labelled row of examples inside a section. */
export function Row({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className={styles.styleguideRowBlock}>
      {label && <p className={styles.styleguideRowLabel}>{label}</p>}
      <div className={styles.styleguideRow}>{children}</div>
    </div>
  );
}
