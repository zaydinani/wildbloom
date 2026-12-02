'use client';

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from 'react';
import clsx from 'clsx';
import styles from './Reveal.module.scss';

export type RevealProps = {
  children: ReactNode;
  /** Element to render. Defaults to `div`. */
  as?: ElementType;
  /** Extra wait before this one appears, in ms (to stagger items in a row). */
  delay?: number;
  className?: string;
};

/**
 * Brings its content in once it scrolls into view: it rises a little out of a
 * soft blur. Content stays visible without JavaScript and for people who ask
 * for reduced motion (the hidden start state only applies when scripts run).
 */
export function Reveal({ children, as: Component = 'div', delay = 0, className }: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (typeof IntersectionObserver === 'undefined') {
      element.dataset.revealed = 'true';
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.revealed = 'true';
          observer.unobserve(entry.target);
        }
      },
      // A bit before it is fully on screen, so it never lags behind a quick scroll.
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <Component
      ref={ref}
      className={clsx(styles.reveal, className)}
      style={delay ? ({ '--reveal-delay': `${delay}ms` } as CSSProperties) : undefined}
    >
      {children}
    </Component>
  );
}
