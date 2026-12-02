import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Container } from '@/components/layout/Container';
import { Icon } from '@/components/ui';
import { Marquee } from '../Marquee';
import styles from './Testimonials.module.scss';

export type Testimonial = {
  quote: string;
  name: string;
  /** A short line under the name, e.g. "Malabata · Anniversary bouquet". */
  detail?: string;
  /** Out of 5. */
  rating: number;
  /** Read out for the stars, e.g. "Rated 5 out of 5". */
  ratingLabel: string;
  /** Read out for the card, e.g. "Review 2 of 6". */
  slideLabel: string;
};

export type TestimonialsProps = {
  eyebrow?: ReactNode;
  /** Put an <em> around a word to set it in the italic display face. */
  title: ReactNode;
  items: Testimonial[];
  labels: { region: string };
  className?: string;
};

/**
 * Customer reviews gliding endlessly across the screen, right to left, like
 * the occasions row (see Marquee).
 */
export function Testimonials({ eyebrow, title, items, labels, className }: TestimonialsProps) {
  return (
    <section className={clsx(styles.testimonials, className)} aria-label={labels.region}>
      <Container size="xl">
        <div className={styles.testimonialsHeader}>
          {eyebrow && <p className={styles.testimonialsEyebrow}>{eyebrow}</p>}
          <h2 className={styles.testimonialsTitle}>{title}</h2>
        </div>
        <Marquee itemSize="lg" itemClassName={styles.testimonialsSlide} label={labels.region}>
          {items.map((item, index) => (
            <figure key={index} className={styles.testimonialsCard} aria-label={item.slideLabel}>
              <span className={styles.testimonialsQuoteMark} aria-hidden="true">
                &ldquo;
              </span>
              <p className={styles.testimonialsStars} role="img" aria-label={item.ratingLabel}>
                {Array.from({ length: 5 }, (_, star) => (
                  <Icon
                    key={star}
                    name="star"
                    size="sm"
                    className={clsx(star < item.rating && styles.testimonialsStarIsOn)}
                  />
                ))}
              </p>
              <blockquote className={styles.testimonialsQuote}>
                <p>{item.quote}</p>
              </blockquote>
              <figcaption className={styles.testimonialsAuthor}>
                <span className={styles.testimonialsAvatar} aria-hidden="true">
                  {item.name.charAt(0)}
                </span>
                <span>
                  <strong>{item.name}</strong>
                  {item.detail && <span>{item.detail}</span>}
                </span>
              </figcaption>
            </figure>
          ))}
        </Marquee>
      </Container>
    </section>
  );
}
