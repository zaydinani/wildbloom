import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Container } from '@/components/layout/Container';
import { Icon, type IconName } from '@/components/ui';
import styles from './ShowcaseHero.module.scss';
import { ShowcaseHeroFlowers } from './ShowcaseHeroFlowers';

type HeroFlower = { src: string; alt: string };

export type ShowcaseHeroHighlight = { icon: IconName; title: ReactNode; text: ReactNode };

export type ShowcaseHeroProps = {
  eyebrow?: ReactNode;
  /** Put an <em> around the words to show large, in the accent colour, on their own line. */
  title: ReactNode;
  description?: ReactNode;
  /** Buttons / links (use the `outlineInverse` variant for secondary buttons). */
  actions?: ReactNode;
  /** Small reassurance cards under the actions (two read best). */
  highlights?: ShowcaseHeroHighlight[];
  /**
   * Three cut-out flowers (transparent PNG/WebP). They appear stacked, then the
   * `start` and `end` ones slide out to either side while `center` stays.
   */
  flowers: { center: HeroFlower; start: HeroFlower; end: HeroFlower };
  className?: string;
};

/**
 * Dark home hero: a large title with an accent line, the actions, small
 * highlight cards, and three cut-out flowers that fade in stacked, then part:
 * one stays in the middle, the others slide out to each side and a little down.
 * Fills the first screen on wide screens, content centred vertically.
 */
export function ShowcaseHero({
  eyebrow,
  title,
  description,
  actions,
  highlights,
  flowers,
  className,
}: ShowcaseHeroProps) {
  return (
    <section className={clsx(styles.showcaseHero, className)}>
      <Container size="xl" className={styles.showcaseHeroLayout}>
        <div className={styles.showcaseHeroContent}>
          {eyebrow && <p className={styles.showcaseHeroEyebrow}>{eyebrow}</p>}
          <h1 className={styles.showcaseHeroTitle}>{title}</h1>
          {description && <p className={styles.showcaseHeroDescription}>{description}</p>}
          {actions && <div className={styles.showcaseHeroActions}>{actions}</div>}
          {highlights && highlights.length > 0 && (
            <ul className={styles.showcaseHeroHighlights}>
              {highlights.map((highlight, index) => (
                <li key={index} className={styles.showcaseHeroHighlight}>
                  <span className={styles.showcaseHeroHighlightIcon} aria-hidden="true">
                    <Icon name={highlight.icon} size="sm" />
                  </span>
                  <span className={styles.showcaseHeroHighlightText}>
                    <strong>{highlight.title}</strong>
                    <span>{highlight.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <ShowcaseHeroFlowers flowers={flowers} />
      </Container>
    </section>
  );
}
