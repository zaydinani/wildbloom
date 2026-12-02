import { Children, type CSSProperties, type ReactNode } from 'react';
import clsx from 'clsx';
import { InteractiveMarquee } from './InteractiveMarquee';
import styles from './Marquee.module.scss';

const itemSizeClass = {
  md: styles.marqueeSizeMd,
  lg: styles.marqueeSizeLg,
};

export type MarqueeProps = {
  /** Cards; each child becomes one item of the row. */
  children: ReactNode;
  /** Accessible name of the list. */
  label?: string;
  /** Item width: md ≈ 16rem (photo cards), lg ≈ 22rem (text cards such as reviews). */
  itemSize?: 'md' | 'lg';
  /** Extra class for each item (e.g. to stretch cards to the same height). */
  itemClassName?: string;
  /**
   * Let people take over: pauses under the mouse, can be dragged, swiped or
   * scrolled (for rows of links). Without it the row never stops for the mouse.
   */
  interactive?: boolean;
  className?: string;
};

/**
 * A row of cards that glides endlessly towards the start side (right to left
 * in French and English) and never stops for the mouse. It only waits while a
 * keyboard user has a card focused, so they can reach it. With reduced motion
 * it is a plain scrolling row. The second copy that makes the loop seamless is
 * hidden from assistive tech and the keyboard.
 */
export function Marquee({
  children,
  label,
  itemSize = 'md',
  itemClassName,
  interactive = false,
  className,
}: MarqueeProps) {
  const items = Children.toArray(children);
  if (interactive) {
    return (
      <InteractiveMarquee
        items={items}
        label={label}
        sizeClassName={itemSizeClass[itemSize]}
        itemClassName={itemClassName}
        className={className}
      />
    );
  }
  const style = { '--marquee-items': items.length } as CSSProperties;
  return (
    // Focusable so keyboard users can scroll it (reduced motion) or pause it (focus stops the glide).
    <div
      className={clsx(styles.marquee, itemSizeClass[itemSize], className)}
      style={style}
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      <ul className={styles.marqueeTrack}>
        {items.map((child, index) => (
          <li key={index} className={clsx(styles.marqueeItem, itemClassName)}>
            {child}
          </li>
        ))}
      </ul>
      <ul className={clsx(styles.marqueeTrack, styles.marqueeTrackCopy)} aria-hidden="true" inert>
        {items.map((child, index) => (
          <li key={index} className={clsx(styles.marqueeItem, itemClassName)}>
            {child}
          </li>
        ))}
      </ul>
    </div>
  );
}
