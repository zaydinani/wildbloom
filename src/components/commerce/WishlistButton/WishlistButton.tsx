'use client';

import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui';
import { cn } from '@/lib/utils/cn';
import styles from './WishlistButton.module.scss';

const variantClass = {
  overlay: styles.wishlistButtonVariantOverlay,
  outline: styles.wishlistButtonVariantOutline,
};

export interface WishlistButtonProps {
  /** True when the product is in the wishlist. */
  active: boolean;
  onToggle: () => void;
  /** Product name, for the accessible label ("Ajouter Jardin d'Été aux favoris"). */
  productName: string;
  /** `overlay` = round button on a photo, `outline` = next to the add-to-cart button. */
  variant?: 'overlay' | 'outline';
  className?: string;
}

/** Heart toggle. Purely visual: the caller owns the wishlist state. */
export function WishlistButton({
  active,
  onToggle,
  productName,
  variant = 'overlay',
  className,
}: WishlistButtonProps) {
  const t = useTranslations('wishlist');

  return (
    <button
      type="button"
      className={cn(
        styles.wishlistButton,
        variantClass[variant],
        active && styles.wishlistButtonIsActive,
        className,
      )}
      aria-pressed={active}
      aria-label={t('toggleLabel', { name: productName })}
      title={active ? t('remove') : t('add')}
      onClick={onToggle}
    >
      <Icon name={active ? 'heartFilled' : 'heart'} className={styles.wishlistButtonIcon} />
    </button>
  );
}
