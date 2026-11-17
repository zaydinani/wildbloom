'use client';

import { useState } from 'react';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import { useToast } from '@/components/ui';
import { useRouter } from '@/i18n/navigation';
import { useAdminClient } from '../../useAdminClient';
import { productActionError } from '../productErrors';
import styles from './ProductToggle.module.scss';

export type ProductToggleProps = {
  productId: string;
  field: 'inStock' | 'featured';
  value: boolean;
  /** Accessible name, e.g. "In stock: Jardin d'été". */
  label: string;
  onText: string;
  offText: string;
};

/** A switch in the products list (stock, featured), saved as soon as it's flipped. */
export function ProductToggle({
  productId,
  field,
  value,
  label,
  onText,
  offText,
}: ProductToggleProps) {
  const t = useTranslations('admin.products');
  const client = useAdminClient();
  const router = useRouter();
  const { toast } = useToast();
  // Shown immediately; put back if the save fails.
  const [checked, setChecked] = useState(value);
  const [saving, setSaving] = useState(false);

  const flip = async () => {
    const next = !checked;
    setChecked(next);
    setSaving(true);
    try {
      await client.patch(`/admin/products/${productId}`, { [field]: next });
      router.refresh();
    } catch (caught) {
      setChecked(!next);
      toast({
        variant: 'error',
        title: t('errors.title'),
        description: t(`errors.${productActionError(caught)}`),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={saving}
      className={clsx(styles.productToggle, checked && styles.productToggleIsOn)}
      onClick={flip}
    >
      <span className={styles.productToggleTrack} aria-hidden="true">
        <span className={styles.productToggleThumb} />
      </span>
      <span className={styles.productToggleText}>{checked ? onText : offText}</span>
    </button>
  );
}
