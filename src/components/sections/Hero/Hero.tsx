import Image from 'next/image';
import type { ReactNode } from 'react';
import { Container } from '@/components/layout/Container';
import clsx from 'clsx';
import styles from './Hero.module.scss';

export type HeroProps = {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Buttons / links. */
  actions?: ReactNode;
  /** Small reassurance line under the actions. */
  note?: ReactNode;
  image: { src: string; alt: string };
  /** Optional second, smaller image overlapping the first. */
  secondaryImage?: { src: string; alt: string };
  className?: string;
};

/** Split hero: text on one side, arch-shaped photo on the other. Stacks on mobile. */
export function Hero({
  eyebrow,
  title,
  description,
  actions,
  note,
  image,
  secondaryImage,
  className,
}: HeroProps) {
  return (
    <section className={clsx(styles.hero, className)}>
      <Container size="xl" className={styles.heroLayout}>
        <div className={styles.heroContent}>
          {eyebrow && <p className={styles.heroEyebrow}>{eyebrow}</p>}
          <h1 className={styles.heroTitle}>{title}</h1>
          {description && <p className={styles.heroDescription}>{description}</p>}
          {actions && <div className={styles.heroActions}>{actions}</div>}
          {note && <div className={styles.heroNote}>{note}</div>}
        </div>
        <div className={styles.heroVisual}>
          <div className={styles.heroArch}>
            <Image
              src={image.src}
              alt={image.alt}
              fill
              priority
              fetchPriority="high"
              sizes="(min-width: 960px) 45vw, 100vw"
              className={styles.heroImage}
            />
          </div>
          {secondaryImage && (
            <div className={styles.heroSecondary}>
              <Image
                src={secondaryImage.src}
                alt={secondaryImage.alt}
                fill
                sizes="(min-width: 960px) 15vw, 35vw"
                className={styles.heroImage}
              />
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}
