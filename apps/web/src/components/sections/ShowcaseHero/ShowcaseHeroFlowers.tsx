'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import styles from './ShowcaseHero.module.scss';

type HeroFlower = { src: string; alt: string };

export type ShowcaseHeroFlowersProps = {
  flowers: { center: HeroFlower; start: HeroFlower; end: HeroFlower };
};

/** Longest wait for the photos before the flowers part anyway. */
const READY_TIMEOUT = 2500;

const positions = [
  ['start', styles.showcaseHeroFlowerStart],
  ['end', styles.showcaseHeroFlowerEnd],
  ['center', styles.showcaseHeroFlowerCenter],
] as const;

/**
 * The hero's three flowers. The parting animation (CSS) only starts once all
 * three images have loaded, so slow connections still see it from the start.
 */
export function ShowcaseHeroFlowers({ flowers }: ShowcaseHeroFlowersProps) {
  const [ready, setReady] = useState(false);
  const loaded = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), READY_TIMEOUT);
    return () => window.clearTimeout(timer);
  }, []);

  const onLoad = () => {
    loaded.current += 1;
    if (loaded.current >= positions.length) setReady(true);
  };

  return (
    <div className={styles.showcaseHeroVisual} data-ready={ready || undefined}>
      <div className={styles.showcaseHeroGlow} aria-hidden="true" />
      {positions.map(([position, positionClass]) => (
        <div key={position} className={clsx(styles.showcaseHeroFlower, positionClass)}>
          <div className={styles.showcaseHeroFlowerFloat}>
            <Image
              src={flowers[position].src}
              alt={flowers[position].alt}
              fill
              priority
              sizes="(min-width: 960px) 26vw, 55vw"
              className={styles.showcaseHeroImage}
              onLoad={onLoad}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
