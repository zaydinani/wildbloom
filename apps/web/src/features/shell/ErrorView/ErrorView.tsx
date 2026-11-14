'use client';

import type { ReactNode } from 'react';
import { Button, Icon } from '@/components/ui';
import styles from '../NotFoundHero/NotFoundHero.module.scss';

export type ErrorViewProps = {
  title: string;
  text: string;
  retryLabel: string;
  onRetry: () => void;
  /** Link back to the home page. */
  homeLink: ReactNode;
};

/** Shown when a page fails to render. Looks like the 404 page, minus the code. */
export function ErrorView({ title, text, retryLabel, onRetry, homeLink }: ErrorViewProps) {
  return (
    <section className={styles.notFoundHero} role="alert">
      <span className={styles.notFoundHeroIcon}>
        <Icon name="flower" size="lg" />
      </span>
      <h1 className={styles.notFoundHeroTitle}>{title}</h1>
      <p className={styles.notFoundHeroText}>{text}</p>
      <div className={styles.notFoundHeroActions}>
        <Button size="lg" onClick={onRetry}>
          {retryLabel}
        </Button>
        {homeLink}
      </div>
    </section>
  );
}
