import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils/cn';
import styles from './Skeleton.module.scss';

const variantClass = {
  text: styles.skeletonVariantText,
  rect: styles.skeletonVariantRect,
  circle: styles.skeletonVariantCircle,
};

export interface SkeletonProps {
  /** `text` = line of text, `rect` = block (images, cards), `circle` = avatar. */
  variant?: 'text' | 'rect' | 'circle';
  /** Any CSS length. Defaults to 100% (text/rect). */
  width?: CSSProperties['width'];
  /** Any CSS length. Text defaults to one line; circle uses `width`. */
  height?: CSSProperties['height'];
  /** For `text`: number of lines. The last one is shorter. */
  lines?: number;
  className?: string;
}

/** Placeholder shown while content loads. Hidden from screen readers. */
export function Skeleton({ variant = 'text', width, height, lines = 1, className }: SkeletonProps) {
  if (variant === 'text' && lines > 1) {
    return (
      <span className={cn(styles.skeletonStack, className)} aria-hidden="true">
        {Array.from({ length: lines }, (_, index) => (
          <span
            key={index}
            className={cn(styles.skeleton, styles.skeletonVariantText)}
            style={{ width: index === lines - 1 ? '60%' : width, height }}
          />
        ))}
      </span>
    );
  }

  return (
    <span
      className={cn(styles.skeleton, variantClass[variant], className)}
      style={{ width, height: variant === 'circle' ? (height ?? width) : height }}
      aria-hidden="true"
    />
  );
}
