import Image from 'next/image';
import { siteConfig } from '@/config/site.config';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils/cn';
import styles from './Logo.module.css';

export interface LogoProps {
  size?: 'md' | 'lg';
  /** Accessible name of the link, e.g. "Wildbloom — Accueil". Defaults to the wordmark. */
  label?: string;
  className?: string;
}

/** Placeholder brand mark (flower + wordmark) linking home. Set `logo.image` in site.config to use your own. */
export function Logo({ size = 'md', label, className }: LogoProps) {
  const { text, image } = siteConfig.logo;

  return (
    <Link href="/" className={cn(styles.root, styles[size], className)} aria-label={label}>
      {image ? (
        <Image src={image} alt={text} width={160} height={40} className={styles.image} priority />
      ) : (
        <>
          <svg viewBox="0 0 32 32" className={styles.mark} aria-hidden="true">
            {[0, 72, 144, 216, 288].map((angle) => (
              <ellipse
                key={angle}
                cx="16"
                cy="9"
                rx="4.6"
                ry="7"
                className={styles.petal}
                transform={`rotate(${angle} 16 16)`}
              />
            ))}
            <circle cx="16" cy="16" r="3.4" className={styles.heart} />
          </svg>
          <span className={styles.wordmark}>{text}</span>
        </>
      )}
    </Link>
  );
}
