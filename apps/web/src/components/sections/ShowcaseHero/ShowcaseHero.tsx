import Image from 'next/image';
import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Container } from '@/components/layout/Container';
import { Icon, type IconName } from '@/components/ui';
import styles from './ShowcaseHero.module.scss';

export type ShowcaseHeroHighlight = { icon: IconName; title: ReactNode; text: ReactNode };

export type ShowcaseHeroProps = {
  eyebrow?: ReactNode;
  /** Put an <em> around the words to show large, in the accent colour, on their own line. */
  title: ReactNode;
  description?: ReactNode;
  /** Buttons / links. */
  actions?: ReactNode;
  /** Small reassurance cards under the actions (two read best). */
  highlights?: ShowcaseHeroHighlight[];
  /**
   * The flowers, shown whole with nothing behind them. Use a transparent PNG
   * or a photo on a pure white background (the white melts into the pink).
   */
  image: { src: string; alt: string };
  /** A smaller bunch in front of the big one, same rules as `image`. */
  secondaryImage?: { src: string; alt: string };
  className?: string;
};

/**
 * Home hero on a blush background: a large title with an accent line, the
 * actions, small highlight cards, and cut-out flowers on the other side.
 * Fills the first screen on wide screens, content centred vertically.
 */
export function ShowcaseHero({
  eyebrow,
  title,
  description,
  actions,
  highlights,
  image,
  secondaryImage,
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
        <div className={styles.showcaseHeroVisual}>
          <div className={styles.showcaseHeroGlow} aria-hidden="true" />
          <div className={styles.showcaseHeroMain}>
            <Image
              src={image.src}
              alt={image.alt}
              fill
              priority
              fetchPriority="high"
              sizes="(min-width: 960px) 40vw, 80vw"
              className={styles.showcaseHeroImage}
            />
          </div>
          {secondaryImage && (
            <div className={styles.showcaseHeroSecondary}>
              <Image
                src={secondaryImage.src}
                alt={secondaryImage.alt}
                fill
                sizes="(min-width: 960px) 18vw, 40vw"
                className={styles.showcaseHeroImage}
              />
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}
