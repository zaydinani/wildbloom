import { Icon } from '@/components/ui';
import { whatsappUrl } from '@/lib/whatsapp';
import styles from './WhatsAppButton.module.scss';

export type WhatsAppButtonProps = {
  /** Accessible name and tooltip, e.g. "Écrivez-nous sur WhatsApp". */
  label: string;
  /** The shop's WhatsApp number (from its settings). */
  phone: string;
  /** Pre-filled chat message. */
  message?: string;
};

/** Floating WhatsApp chat button, fixed to the bottom end corner. Number comes from the shop settings. */
export function WhatsAppButton({ label, phone, message }: WhatsAppButtonProps) {
  return (
    <aside aria-label={label}>
      <a
        href={whatsappUrl({ phone, message })}
        className={styles.whatsAppButton}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        title={label}
      >
        <Icon name="whatsapp" size="lg" className={styles.whatsAppButtonIcon} />
      </a>
    </aside>
  );
}
