'use client';

import { useState } from 'react';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import { useToast } from '@/components/ui';
import { useRouter } from '@/i18n/navigation';
import { formErrorCode } from '../../formErrors';
import { useAdminClient } from '../../useAdminClient';
import styles from './SaveSwitch.module.scss';

export type SaveSwitchProps = {
  /** API path patched with `{ [field]: value }`, e.g. "/admin/add-ons/vase". */
  path: string;
  field: string;
  value: boolean;
  /** Accessible name, e.g. "In stock: Summer Garden". */
  label: string;
  onText: string;
  offText: string;
};

/** A switch in a dashboard list (stock, featured, active…), saved as soon as it's flipped. */
export function SaveSwitch({ path, field, value, label, onText, offText }: SaveSwitchProps) {
  const t = useTranslations('admin.form');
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
      await client.patch(path, { [field]: next });
      router.refresh();
    } catch (caught) {
      setChecked(!next);
      toast({
        variant: 'error',
        title: t('errorsTitle'),
        description: t(`errors.${formErrorCode(caught)}`),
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
      className={clsx(styles.saveSwitch, checked && styles.saveSwitchIsOn)}
      onClick={flip}
    >
      <span className={styles.saveSwitchTrack} aria-hidden="true">
        <span className={styles.saveSwitchThumb} />
      </span>
      <span className={styles.saveSwitchText}>{checked ? onText : offText}</span>
    </button>
  );
}
