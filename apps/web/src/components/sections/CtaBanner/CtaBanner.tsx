import type { ReactNode } from 'react';
import { Container } from '@/components/layout/Container';
import clsx from 'clsx';
import styles from './CtaBanner.module.scss';

const toneClass = {
  dark: styles.ctaBannerToneDark,
  soft: styles.ctaBannerToneSoft,
};

export type CtaBannerProps = {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Background: `dark` (ink) or `soft` (blush). */
  tone?: 'dark' | 'soft';
  className?: string;
};

/** Full-width call-to-action band with a title, text and buttons. */
export function CtaBanner({
  title,
  description,
  actions,
  tone = 'dark',
  className,
}: CtaBannerProps) {
  return (
    <section className={clsx(styles.ctaBanner, className)}>
      <Container size="xl">
        <div className={clsx(styles.ctaBannerPanel, toneClass[tone])}>
          <div className={styles.ctaBannerText}>
            <h2 className={styles.ctaBannerTitle}>{title}</h2>
            {description && <p className={styles.ctaBannerDescription}>{description}</p>}
          </div>
          {actions && <div className={styles.ctaBannerActions}>{actions}</div>}
        </div>
      </Container>
    </section>
  );
}
