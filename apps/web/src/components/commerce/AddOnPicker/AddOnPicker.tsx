'use client';

import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/ui';
import type { AddOn } from '@/lib/data/types';
import { formatMoney } from '@/lib/format/money';
import clsx from 'clsx';
import styles from './AddOnPicker.module.scss';

export type AddOnPickerProps = {
  addOns: AddOn[];
  /** ids of the selected add-ons. */
  value: string[];
  onChange: (ids: string[]) => void;
  className?: string;
};

/** Checkable tiles for optional extras (vase, chocolates, balloon, card). */
export function AddOnPicker({ addOns, value, onChange, className }: AddOnPickerProps) {
  const locale = useLocale();
  const t = useTranslations('product');

  const toggle = (id: string, checked: boolean) =>
    onChange(checked ? [...value, id] : value.filter((selected) => selected !== id));

  return (
    <fieldset className={clsx(styles.addOnPicker, className)}>
      <legend className={styles.addOnPickerLegend}>
        {t('addOnsLegend')} <span className={styles.addOnPickerOptional}>({t('optional')})</span>
      </legend>
      <ul className={styles.addOnPickerList}>
        {addOns.map((addOn) => {
          const checked = value.includes(addOn.id);
          return (
            <li key={addOn.id}>
              <label
                className={clsx(styles.addOnPickerTile, checked && styles.addOnPickerIsChecked)}
              >
                <input
                  type="checkbox"
                  className={styles.addOnPickerInput}
                  checked={checked}
                  onChange={(event) => toggle(addOn.id, event.target.checked)}
                />
                <span className={styles.addOnPickerThumb}>
                  <Image src={addOn.image.src} alt="" fill sizes="56px" />
                </span>
                <span className={styles.addOnPickerText}>
                  <span className={styles.addOnPickerName}>{addOn.name[locale]}</span>
                  <span className={styles.addOnPickerPrice}>
                    + {formatMoney(addOn.price, locale)}
                  </span>
                </span>
                <span className={styles.addOnPickerCheck} aria-hidden="true">
                  <Icon name={checked ? 'check' : 'plus'} size="sm" />
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
