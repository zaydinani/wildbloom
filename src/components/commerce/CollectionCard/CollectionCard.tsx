import Image from 'next/image';
import type { ComponentProps } from 'react';
import { Icon } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils/cn';
import styles from './CollectionCard.module.css';

export interface CollectionCardProps {
  href: ComponentProps<typeof Link>['href'];
  title: string;
  description?: string;
  image: { src: string; alt: string };
  /** `tall` = 3:4 with text over the image, `compact` = square image with text below. */
  variant?: 'tall' | 'compact';
  headingLevel?: 2 | 3;
  className?: string;
}

/** Link tile for a category or an occasion. */
export function CollectionCard({
  href,
  title,
  description,
  image,
  variant = 'tall',
  headingLevel = 3,
  className,
}: CollectionCardProps) {
  const Heading = `h${headingLevel}` as const;

  return (
    <article className={cn(styles.root, styles[variant], className)}>
      <div className={styles.media}>
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes="(min-width: 1100px) 300px, (min-width: 640px) 33vw, 70vw"
          className={styles.image}
        />
      </div>
      <div className={styles.body}>
        <Heading className={styles.title}>
          <Link href={href} className={styles.link}>
            {title}
          </Link>
        </Heading>
        {description && <p className={styles.description}>{description}</p>}
        <Icon name="arrowEnd" size="sm" className={styles.arrow} />
      </div>
    </article>
  );
}
