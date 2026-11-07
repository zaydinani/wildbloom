'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import clsx from 'clsx';
import styles from './ProductGallery.module.scss';

export type ProductGalleryProps = {
  images: { src: string; alt: string }[];
  className?: string;
};

/** Main product image with selectable thumbnails. Thumbnails hide when there is one image. */
export function ProductGallery({ images, className }: ProductGalleryProps) {
  const t = useTranslations('product');
  const [activeIndex, setActiveIndex] = useState(0);
  const active = images[activeIndex] ?? images[0];

  return (
    <div className={clsx(styles.productGallery, className)}>
      <div className={styles.productGalleryMain}>
        {active && (
          <Image
            key={active.src}
            src={active.src}
            alt={active.alt}
            fill
            priority
            fetchPriority="high"
            sizes="(min-width: 960px) 50vw, 100vw"
            className={styles.productGalleryMainImage}
          />
        )}
      </div>
      {images.length > 1 && (
        <ul className={styles.productGalleryThumbs} aria-label={t('gallery')}>
          {images.map((image, index) => (
            <li key={image.src}>
              <button
                type="button"
                className={clsx(
                  styles.productGalleryThumb,
                  index === activeIndex && styles.productGalleryThumbIsActive,
                )}
                aria-label={t('showImage', { index: index + 1 })}
                aria-pressed={index === activeIndex}
                onClick={() => setActiveIndex(index)}
              >
                <Image src={image.src} alt="" fill sizes="80px" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
