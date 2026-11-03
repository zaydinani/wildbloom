'use client';

import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/ui';
import type { AddOn } from '@/lib/data/types';
import { formatMoney } from '@/lib/format/money';
import { cn } from '@/lib/utils/cn';
import styles from './AddOnPicker.module.css';

export interface AddOnPickerProps {
  addOns: AddOn[];
  /** ids of the selected add-ons. */
  value: string[];
  onChange: (ids: string[]) => void;
  className?: string;
}

/** Checkable tiles for optional extras (vase, chocolates, balloon, card). */
export function AddOnPicker({ addOns, value, onChange, className }: AddOnPickerProps) {
  const locale = useLocale();
  const t = useTranslations('product');

  const toggle = (id: string, checked: boolean) =>
    onChange(checked ? [...value, id] : value.filter((selected) => selected !== id));

  return (
    <fieldset className={cn(styles.root, className)}>
      <legend className={styles.legend}>
        {t('addOnsLegend')} <span className={styles.optional}>({t('optional')})</span>
      </legend>
      <ul className={styles.list}>
        {addOns.map((addOn) => {
          const checked = value.includes(addOn.id);
          return (
            <li key={addOn.id}>
              <label className={cn(styles.tile, checked && styles.checked)}>
                <input
                  type="checkbox"
                  className={styles.input}
                  checked={checked}
                  onChange={(event) => toggle(addOn.id, event.target.checked)}
                />
                <span className={styles.thumb}>
                  <Image src={addOn.image.src} alt="" fill sizes="56px" />
                </span>
                <span className={styles.text}>
                  <span className={styles.name}>{addOn.name[locale]}</span>
                  <span className={styles.price}>+ {formatMoney(addOn.price, locale)}</span>
                </span>
                <span className={styles.check} aria-hidden="true">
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
