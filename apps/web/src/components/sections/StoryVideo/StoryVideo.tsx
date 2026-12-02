'use client';

import Image from 'next/image';
import { useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { Container } from '@/components/layout/Container';
import { Icon, Modal, type IconName } from '@/components/ui';
import styles from './StoryVideo.module.scss';

export type StoryVideoFeature = { icon: IconName; title: ReactNode; text: ReactNode };

export type StoryVideoProps = {
  /** Put an <em> around a word to set it in the italic display face. */
  title: ReactNode;
  image: { src: string; alt: string };
  /** A video file (.mp4). Without it the photo shows without a play button. */
  videoUrl?: string;
  /** Exactly what the reassurances say; four read best (2 × 2). */
  features: StoryVideoFeature[];
  labels: { play: string; close: string; videoTitle: string };
  className?: string;
};

/**
 * "How we make it": a photo with a play button that opens the film, next to a
 * panel of features with line icons.
 */
export function StoryVideo({
  title,
  image,
  videoUrl,
  features,
  labels,
  className,
}: StoryVideoProps) {
  const [playing, setPlaying] = useState(false);

  return (
    <section className={clsx(styles.storyVideo, className)}>
      <Container size="xl">
        <h2 className={styles.storyVideoTitle}>{title}</h2>
        <div className={styles.storyVideoLayout}>
          <div className={styles.storyVideoMedia}>
            <Image
              src={image.src}
              alt={image.alt}
              fill
              sizes="(min-width: 960px) 46vw, 92vw"
              className={styles.storyVideoImage}
            />
            {videoUrl && (
              <button
                type="button"
                className={styles.storyVideoPlay}
                aria-label={labels.play}
                onClick={() => setPlaying(true)}
              >
                <Icon name="play" size="lg" />
              </button>
            )}
          </div>
          <ul className={styles.storyVideoFeatures}>
            {features.map((feature, index) => (
              <li key={index} className={styles.storyVideoFeature}>
                <span className={styles.storyVideoFeatureIcon} aria-hidden="true">
                  <Icon name={feature.icon} size="lg" />
                </span>
                <h3 className={styles.storyVideoFeatureTitle}>{feature.title}</h3>
                <p className={styles.storyVideoFeatureText}>{feature.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </Container>

      {videoUrl && (
        <Modal
          open={playing}
          onClose={() => setPlaying(false)}
          title={labels.videoTitle}
          closeLabel={labels.close}
          size="lg"
        >
          {/* Mounted only while open, so it starts and stops with the dialog. */}
          {playing && (
            <video
              className={styles.storyVideoPlayer}
              src={videoUrl}
              controls
              autoPlay
              playsInline
            />
          )}
        </Modal>
      )}
    </section>
  );
}
