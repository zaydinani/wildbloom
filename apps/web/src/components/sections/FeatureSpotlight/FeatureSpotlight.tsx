import Image from 'next/image';
import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Container } from '@/components/layout/Container';
import styles from './FeatureSpotlight.module.scss';

export type FeatureSpotlightProps = {
  eyebrow?: ReactNode;
  /** Put an <em> around a word to set it in the italic display face. */
  title: ReactNode;
  subtitle?: ReactNode;
  text: ReactNode;
  action?: ReactNode;
  image: { src: string; alt: string };
  className?: string;
};

/**
 * A dark card that puts one thing forward (the flower of the moment): a round
 * photo overlapping its corner, with fine rings that slowly swell, shrink and
 * cross each other, and a short text.
 */
export function FeatureSpotlight({
  eyebrow,
  title,
  subtitle,
  text,
  action,
  image,
  className,
}: FeatureSpotlightProps) {
  return (
    <section className={clsx(styles.featureSpotlight, className)}>
      <Container size="xl">
        <div className={styles.featureSpotlightCard}>
          <div className={styles.featureSpotlightMedia}>
            <span className={styles.featureSpotlightRings} aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <div className={styles.featureSpotlightPhoto}>
              <Image
                src={image.src}
                alt={image.alt}
                fill
                sizes="(min-width: 960px) 320px, 220px"
                className={styles.featureSpotlightImage}
              />
            </div>
          </div>
          <div className={styles.featureSpotlightContent}>
            {eyebrow && <p className={styles.featureSpotlightEyebrow}>{eyebrow}</p>}
            <h2 className={styles.featureSpotlightTitle}>{title}</h2>
            {subtitle && <p className={styles.featureSpotlightSubtitle}>{subtitle}</p>}
            <p className={styles.featureSpotlightText}>{text}</p>
            {action && <div className={styles.featureSpotlightAction}>{action}</div>}
          </div>
        </div>
      </Container>
    </section>
  );
}
