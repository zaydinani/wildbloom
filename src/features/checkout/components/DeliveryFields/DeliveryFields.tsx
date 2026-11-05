'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Checkbox, Input, Select, Textarea } from '@/components/ui';
import { siteConfig } from '@/config/site.config';
import { DeliverySchedulePicker } from '@/features/delivery/components/DeliverySchedulePicker';
import type { ShopClock } from '@/features/delivery/schedule';
import { formatMoney } from '@/lib/format/money';
import { fieldId, useFieldError, type CheckoutForm } from '../../form';
import { GIFT_MESSAGE_MAX, type FieldErrors } from '../../schema';
import styles from './DeliveryFields.module.scss';

type DeliveryValues = CheckoutForm['delivery'];

export interface DeliveryFieldsProps {
  values: DeliveryValues;
  errors: FieldErrors;
  clock: ShopClock;
  onChange: <K extends keyof DeliveryValues>(field: K, value: DeliveryValues[K]) => void;
  onDateChange: (date: string) => void;
}

/** Step 2: neighbourhood, day and slot, recipient, address and gift message. */
export function DeliveryFields({
  values,
  errors,
  clock,
  onChange,
  onDateChange,
}: DeliveryFieldsProps) {
  const locale = useLocale();
  const t = useTranslations('checkout.delivery');
  const errorFor = useFieldError(errors);

  return (
    <>
      <fieldset className={styles.deliveryFieldsGroup}>
        <legend className={styles.deliveryFieldsGroupTitle}>{t('whereWhen')}</legend>
        <Select
          id={fieldId('zoneId')}
          label={t('zone')}
          placeholder={t('zonePlaceholder')}
          required
          value={values.zoneId}
          error={errorFor('zoneId')}
          onChange={(event) => onChange('zoneId', event.target.value)}
          options={siteConfig.delivery.zones.map((zone) => ({
            value: zone.id,
            label: `${zone.name[locale]} · ${formatMoney(zone.fee, locale)}`,
          }))}
        />
        <Textarea
          id={fieldId('address')}
          label={t('address')}
          placeholder={t('addressPlaceholder')}
          autoComplete="street-address"
          rows={2}
          required
          value={values.address}
          error={errorFor('address')}
          onChange={(event) => onChange('address', event.target.value)}
        />
        <Input
          id={fieldId('instructions')}
          label={t('instructions')}
          placeholder={t('instructionsPlaceholder')}
          value={values.instructions}
          error={errorFor('instructions')}
          onChange={(event) => onChange('instructions', event.target.value)}
        />
        <div data-field="date slotId">
          <DeliverySchedulePicker
            clock={clock}
            date={values.date}
            slotId={values.slotId}
            onDateChange={onDateChange}
            onSlotChange={(slotId) => onChange('slotId', slotId)}
            dateError={errorFor('date')}
            slotError={errorFor('slotId')}
          />
        </div>
      </fieldset>

      <fieldset className={styles.deliveryFieldsGroup}>
        <legend className={styles.deliveryFieldsGroupTitle}>{t('recipient')}</legend>
        <div data-field="sendToSelf">
          <Checkbox
            label={t('sendToSelf')}
            checked={values.sendToSelf}
            error={errorFor('sendToSelf')}
            onChange={(event) => onChange('sendToSelf', event.target.checked)}
          />
        </div>
        {!values.sendToSelf && (
          <div className={styles.deliveryFieldsGrid}>
            <Input
              id={fieldId('recipientName')}
              label={t('recipientName')}
              required
              value={values.recipientName}
              error={errorFor('recipientName')}
              onChange={(event) => onChange('recipientName', event.target.value)}
            />
            <Input
              id={fieldId('recipientPhone')}
              type="tel"
              inputMode="tel"
              label={t('recipientPhone')}
              hint={t('recipientPhoneHint')}
              required
              value={values.recipientPhone}
              error={errorFor('recipientPhone')}
              onChange={(event) => onChange('recipientPhone', event.target.value)}
            />
          </div>
        )}
      </fieldset>

      <fieldset className={styles.deliveryFieldsGroup}>
        <legend className={styles.deliveryFieldsGroupTitle}>{t('card')}</legend>
        <Textarea
          id={fieldId('giftMessage')}
          label={t('giftMessage')}
          placeholder={t('giftMessagePlaceholder')}
          hint={t('giftMessageHint')}
          maxLength={GIFT_MESSAGE_MAX}
          showCount
          value={values.giftMessage}
          error={errorFor('giftMessage')}
          onChange={(event) => onChange('giftMessage', event.target.value)}
        />
        <Checkbox
          label={t('anonymous')}
          checked={values.anonymous}
          onChange={(event) => onChange('anonymous', event.target.checked)}
        />
      </fieldset>
    </>
  );
}
