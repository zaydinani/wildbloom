import Image from 'next/image';
import type { ReactNode } from 'react';
import { Container } from '@/components/layout/Container';
import { cn } from '@/lib/utils/cn';
import styles from './MediaText.module.css';

export interface MediaTextProps {
  image: { src: string; alt: string };
  eyebrow?: ReactNode;
  title: ReactNode;
  /** Paragraphs, lists, links… */
  children: ReactNode;
  /** Image on the end side instead of the start side (desktop). */
  reverse?: boolean;
  /** `arch` = rounded top like the home hero, `rounded` = soft corners. */
  shape?: 'arch' | 'rounded';
  className?: string;
}

/** Image beside text (story, process…). Stacks on mobile with the image first. */
export function MediaText({
  image,
  eyebrow,
  title,
  children,
  reverse = false,
  shape = 'rounded',
  className,
}: MediaTextProps) {
  return (
    <section className={cn(styles.root, className)}>
      <Container size="xl" className={cn(styles.inner, reverse && styles.reverse)}>
        <div className={cn(styles.media, styles[shape])}>
          <Image
            src={image.src}
            alt={image.alt}
            fill
            sizes="(min-width: 960px) 45vw, 100vw"
            className={styles.image}
          />
        </div>
        <div className={styles.content}>
          {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
          <h2 className={styles.title}>{title}</h2>
          <div className={styles.body}>{children}</div>
        </div>
      </Container>
    </section>
  );
}
