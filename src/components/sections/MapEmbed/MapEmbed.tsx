import { cn } from '@/lib/utils/cn';
import styles from './MapEmbed.module.scss';

export interface MapEmbedProps {
  /** Embed URL (Google Maps, OpenStreetMap…). */
  src: string;
  /** Accessible title of the iframe, e.g. "Plan d'accès à l'atelier". */
  title: string;
  className?: string;
}

/** Lazy-loaded map iframe in a rounded frame. */
export function MapEmbed({ src, title, className }: MapEmbedProps) {
  return (
    <div className={cn(styles.mapEmbed, className)}>
      <iframe
        src={src}
        title={title}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
        className={styles.mapEmbedFrame}
      />
    </div>
  );
}
