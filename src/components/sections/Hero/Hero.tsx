import Image from 'next/image';
import type { ReactNode } from 'react';
import { Container } from '@/components/layout/Container';
import { cn } from '@/lib/utils/cn';
import styles from './Hero.module.css';

export interface HeroProps {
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
}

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
    <section className={cn(styles.root, className)}>
      <Container size="xl" className={styles.inner}>
        <div className={styles.content}>
          {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
          <h1 className={styles.title}>{title}</h1>
          {description && <p className={styles.description}>{description}</p>}
          {actions && <div className={styles.actions}>{actions}</div>}
          {note && <div className={styles.note}>{note}</div>}
        </div>
        <div className={styles.visual}>
          <div className={styles.arch}>
            <Image
              src={image.src}
              alt={image.alt}
              fill
              priority
              sizes="(min-width: 960px) 45vw, 100vw"
              className={styles.image}
            />
          </div>
          {secondaryImage && (
            <div className={styles.secondary}>
              <Image
                src={secondaryImage.src}
                alt={secondaryImage.alt}
                fill
                sizes="(min-width: 960px) 15vw, 35vw"
                className={styles.image}
              />
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}
