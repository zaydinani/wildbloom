import Image from 'next/image';
import type { ComponentProps } from 'react';
import clsx from 'clsx';
import { Link } from '@/i18n/navigation';
import styles from './CategoryCard.module.scss';

export type CategoryCardProps = {
  href: ComponentProps<typeof Link>['href'];
  title: string;
  description?: string;
  image: { src: string; alt: string };
  headingLevel?: 2 | 3;
  className?: string;
};

/**
 * A category as a large square photo with a short accent line, the name in the
 * display face and a line of description, centred. The whole card is the link.
 */
export function CategoryCard({
  href,
  title,
  description,
  image,
  headingLevel = 3,
  className,
}: CategoryCardProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <Link href={href} className={clsx(styles.categoryCard, className)}>
      <span className={styles.categoryCardMedia}>
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes="(min-width: 960px) 30vw, (min-width: 640px) 45vw, 92vw"
          className={styles.categoryCardImage}
        />
      </span>
      <span className={styles.categoryCardRule} aria-hidden="true" />
      <Heading className={styles.categoryCardTitle}>{title}</Heading>
      {description && <span className={styles.categoryCardDescription}>{description}</span>}
    </Link>
  );
}
