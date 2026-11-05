'use client';

import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui';
import { fieldId, useFieldError, type CheckoutForm } from '../../form';
import type { FieldErrors } from '../../schema';
import styles from './CustomerFields.module.scss';

export interface CustomerFieldsProps {
  values: CheckoutForm['customer'];
  errors: FieldErrors;
  onChange: (field: keyof CheckoutForm['customer'], value: string) => void;
}

/** Step 1: who is ordering. */
export function CustomerFields({ values, errors, onChange }: CustomerFieldsProps) {
  const t = useTranslations('checkout.customer');
  const errorFor = useFieldError(errors);

  return (
    <div className={styles.customerFieldsGrid}>
      <Input
        id={fieldId('fullName')}
        className={styles.customerFieldsWide}
        label={t('fullName')}
        autoComplete="name"
        required
        value={values.fullName}
        error={errorFor('fullName')}
        onChange={(event) => onChange('fullName', event.target.value)}
      />
      <Input
        id={fieldId('phone')}
        type="tel"
        label={t('phone')}
        hint={t('phoneHint')}
        autoComplete="tel"
        inputMode="tel"
        iconStart="phone"
        required
        value={values.phone}
        error={errorFor('phone')}
        onChange={(event) => onChange('phone', event.target.value)}
      />
      <Input
        id={fieldId('email')}
        type="email"
        label={t('email')}
        hint={t('emailHint')}
        autoComplete="email"
        iconStart="mail"
        value={values.email}
        error={errorFor('email')}
        onChange={(event) => onChange('email', event.target.value)}
      />
    </div>
  );
}
