import type { CSSProperties } from 'react';
import clsx from 'clsx';
import styles from './Skeleton.module.scss';

const variantClass = {
  text: styles.skeletonVariantText,
  rect: styles.skeletonVariantRect,
  circle: styles.skeletonVariantCircle,
};

export type SkeletonProps = {
  /** `text` = line of text, `rect` = block (images, cards), `circle` = avatar. */
  variant?: 'text' | 'rect' | 'circle';
  /** Any CSS length. Defaults to 100% (text/rect). */
  width?: CSSProperties['width'];
  /** Any CSS length. Text defaults to one line; circle uses `width`. */
  height?: CSSProperties['height'];
  /** For `text`: number of lines. The last one is shorter. */
  lines?: number;
  className?: string;
};

/** Placeholder shown while content loads. Hidden from screen readers. */
export function Skeleton({ variant = 'text', width, height, lines = 1, className }: SkeletonProps) {
  if (variant === 'text' && lines > 1) {
    return (
      <span className={clsx(styles.skeletonStack, className)} aria-hidden="true">
        {Array.from({ length: lines }, (_, index) => (
          <span
            key={index}
            className={clsx(styles.skeleton, styles.skeletonVariantText)}
            style={{ width: index === lines - 1 ? '60%' : width, height }}
          />
        ))}
      </span>
    );
  }

  return (
    <span
      className={clsx(styles.skeleton, variantClass[variant], className)}
      style={{ width, height: variant === 'circle' ? (height ?? width) : height }}
      aria-hidden="true"
    />
  );
}
