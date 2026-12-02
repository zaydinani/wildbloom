import Image from 'next/image';
import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Container } from '@/components/layout/Container';
import { buttonStyles, Icon, VisuallyHidden } from '@/components/ui';
import styles from './InstagramGallery.module.scss';

export type InstagramGalleryProps = {
  eyebrow?: ReactNode;
  /** Put an <em> around a word to set it in the italic display face. */
  title: ReactNode;
  description?: ReactNode;
  /** Without the @. */
  handle: string;
  profileUrl: string;
  images: { src: string; alt: string }[];
  labels: {
    follow: string;
    /** Accessible name of each photo link, e.g. "See on Instagram: …". */
    photo: (alt: string) => string;
    /** Tells screen-reader users the links open a new tab. */
    newTab: string;
  };
  className?: string;
};

/** "Follow us on Instagram": a few square photos linking to the profile, and a follow button. */
export function InstagramGallery({
  eyebrow,
  title,
  description,
  handle,
  profileUrl,
  images,
  labels,
  className,
}: InstagramGalleryProps) {
  return (
    <section className={clsx(styles.instagramGallery, className)}>
      <Container size="xl">
        <div className={styles.instagramGalleryHeader}>
          {eyebrow && <p className={styles.instagramGalleryEyebrow}>{eyebrow}</p>}
          <h2 className={styles.instagramGalleryTitle}>{title}</h2>
          {description && <p className={styles.instagramGalleryDescription}>{description}</p>}
          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.instagramGalleryHandle}
          >
            @{handle}
            <VisuallyHidden> ({labels.newTab})</VisuallyHidden>
          </a>
        </div>
        <ul className={styles.instagramGalleryGrid}>
          {images.map((image) => (
            <li key={image.src}>
              <a
                href={profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.instagramGalleryItem}
                aria-label={`${labels.photo(image.alt)} (${labels.newTab})`}
              >
                <Image
                  src={image.src}
                  alt=""
                  fill
                  sizes="(min-width: 960px) 16vw, (min-width: 640px) 32vw, 48vw"
                  className={styles.instagramGalleryImage}
                />
                <span className={styles.instagramGalleryOverlay} aria-hidden="true">
                  <Icon name="instagram" size="lg" />
                </span>
              </a>
            </li>
          ))}
        </ul>
        <div className={styles.instagramGalleryAction}>
          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonStyles({ variant: 'outline' })}
          >
            <Icon name="instagram" size="sm" />
            {labels.follow}
            <VisuallyHidden> ({labels.newTab})</VisuallyHidden>
          </a>
        </div>
      </Container>
    </section>
  );
}
