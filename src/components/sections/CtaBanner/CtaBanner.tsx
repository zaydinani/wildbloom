import type { ReactNode } from 'react';
import { Container } from '@/components/layout/Container';
import { cn } from '@/lib/utils/cn';
import styles from './CtaBanner.module.css';

export interface CtaBannerProps {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Background: `dark` (ink) or `soft` (blush). */
  tone?: 'dark' | 'soft';
  className?: string;
}

/** Full-width call-to-action band with a title, text and buttons. */
export function CtaBanner({
  title,
  description,
  actions,
  tone = 'dark',
  className,
}: CtaBannerProps) {
  return (
    <section className={cn(styles.root, className)}>
      <Container size="xl">
        <div className={cn(styles.panel, styles[tone])}>
          <div className={styles.text}>
            <h2 className={styles.title}>{title}</h2>
            {description && <p className={styles.description}>{description}</p>}
          </div>
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
      </Container>
    </section>
  );
}
