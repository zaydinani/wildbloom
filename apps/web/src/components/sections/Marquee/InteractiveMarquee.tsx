'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import styles from './Marquee.module.scss';

/** Same pace as the CSS marquee (`--duration-marquee-item`): one item every 7 s. */
const MS_PER_ITEM = 7000;
/** Movement (px) after which a press becomes a drag and no longer clicks a card. */
const DRAG_THRESHOLD = 6;
/** After a touch swipe or a wheel scroll, wait this long before gliding again. */
const RESUME_DELAY = 1500;

export type InteractiveMarqueeProps = {
  items: ReactNode[];
  label?: string;
  sizeClassName?: string;
  itemClassName?: string;
  className?: string;
};

/**
 * The gliding row, driven by script so people can take over: it pauses while
 * the mouse is over it, can be dragged with the mouse, swiped on touch screens
 * or scrolled with a trackpad, then glides on from where it was left. A drag
 * never opens the card it started on. Endless in both directions.
 */
export function InteractiveMarquee({
  items,
  label,
  sizeClassName,
  itemClassName,
  className,
}: InteractiveMarqueeProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLUListElement>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const element = viewport.current;
    const copyList = copy.current;
    if (!element || !copyList) return;

    // The copy only makes the loop seamless: out of the keyboard's way
    // (it stays clickable, so a card can be picked wherever the row stops).
    copyList.querySelectorAll<HTMLElement>('a, button').forEach((node) => (node.tabIndex = -1));

    const rtl = getComputedStyle(element).direction === 'rtl' ? -1 : 1;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let position = 0; // distance scrolled from the start, always positive
    let hovered = false;
    let held = false; // finger down or mouse drag
    let resumeAt = 0;
    let lastTime = 0;
    let frame = 0;
    let drag: { x: number; start: number; moved: boolean; id: number } | null = null;

    // Distance from the first list's start to the copy's start = one loop.
    const first = element.firstElementChild as HTMLElement;
    const loopLength = () =>
      Math.abs(copyList.getBoundingClientRect().left - first.getBoundingClientRect().left) || 1;

    const apply = () => {
      const length = loopLength();
      position = ((position % length) + length) % length;
      element.scrollLeft = rtl * position;
    };

    const tick = (time: number) => {
      const elapsed = lastTime ? time - lastTime : 0;
      lastTime = time;
      const focused = element.matches(':has(:focus-visible)');
      if (
        !hovered &&
        !held &&
        !focused &&
        !reducedMotion.matches &&
        time >= resumeAt &&
        !document.hidden
      ) {
        position += (elapsed * loopLength()) / (items.length * MS_PER_ITEM);
        apply();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    // Native scrolling (touch, trackpad, wheel): follow it and keep the loop endless.
    const onScroll = () => {
      const actual = Math.abs(element.scrollLeft);
      if (Math.abs(actual - position) > 2) {
        position = actual;
        resumeAt = performance.now() + RESUME_DELAY;
        const length = loopLength();
        if (position >= length || position <= 0) apply();
      }
    };

    const onPointerEnter = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') hovered = true;
    };
    const onPointerLeave = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') hovered = false;
    };
    const onTouchStart = () => {
      held = true;
    };
    const onTouchEnd = () => {
      held = false;
      resumeAt = performance.now() + RESUME_DELAY;
    };

    // Mouse drag (touch screens already scroll natively).
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      drag = { x: event.clientX, start: position, moved: false, id: event.pointerId };
      held = true;
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      const distance = event.clientX - drag.x;
      if (!drag.moved && Math.abs(distance) > DRAG_THRESHOLD) {
        drag.moved = true;
        setDragging(true);
        element.setPointerCapture(drag.id);
      }
      if (drag.moved) {
        position = drag.start - rtl * distance;
        apply();
      }
    };
    const endDrag = () => {
      if (!drag) return;
      const moved = drag.moved;
      if (element.hasPointerCapture(drag.id)) element.releasePointerCapture(drag.id);
      drag = null;
      held = false;
      setDragging(false);
      if (moved) {
        // The click that follows a drag must not open a card.
        const block = (click: MouseEvent) => {
          click.preventDefault();
          click.stopPropagation();
        };
        element.addEventListener('click', block, { capture: true, once: true });
        setTimeout(() => element.removeEventListener('click', block, { capture: true }), 0);
      }
    };
    // Stop the browser dragging links and photos around as ghost images.
    const onDragStart = (event: DragEvent) => event.preventDefault();

    element.addEventListener('scroll', onScroll, { passive: true });
    element.addEventListener('pointerenter', onPointerEnter);
    element.addEventListener('pointerleave', onPointerLeave);
    element.addEventListener('touchstart', onTouchStart, { passive: true });
    element.addEventListener('touchend', onTouchEnd);
    element.addEventListener('touchcancel', onTouchEnd);
    element.addEventListener('pointerdown', onPointerDown);
    element.addEventListener('pointermove', onPointerMove);
    element.addEventListener('pointerup', endDrag);
    element.addEventListener('pointercancel', endDrag);
    element.addEventListener('dragstart', onDragStart);
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener('scroll', onScroll);
      element.removeEventListener('pointerenter', onPointerEnter);
      element.removeEventListener('pointerleave', onPointerLeave);
      element.removeEventListener('touchstart', onTouchStart);
      element.removeEventListener('touchend', onTouchEnd);
      element.removeEventListener('touchcancel', onTouchEnd);
      element.removeEventListener('pointerdown', onPointerDown);
      element.removeEventListener('pointermove', onPointerMove);
      element.removeEventListener('pointerup', endDrag);
      element.removeEventListener('pointercancel', endDrag);
      element.removeEventListener('dragstart', onDragStart);
    };
  }, [items.length]);

  return (
    <div
      ref={viewport}
      className={clsx(
        styles.marquee,
        styles.marqueeInteractive,
        dragging && styles.marqueeIsDragging,
        sizeClassName,
        className,
      )}
    >
      <ul className={styles.marqueeTrack} aria-label={label}>
        {items.map((child, index) => (
          <li key={index} className={clsx(styles.marqueeItem, itemClassName)}>
            {child}
          </li>
        ))}
      </ul>
      <ul ref={copy} className={styles.marqueeTrack} aria-hidden="true">
        {items.map((child, index) => (
          <li key={index} className={clsx(styles.marqueeItem, itemClassName)}>
            {child}
          </li>
        ))}
      </ul>
    </div>
  );
}
