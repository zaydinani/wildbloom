'use client';

import type { ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Button, Checkbox, RadioGroup } from '@/components/ui';
import { siteConfig } from '@/config/site.config';
import { formatDeliveryDate } from '@/lib/delivery/schedule';
import { intlLocale } from '@/i18n/locales';
import { findZone } from '@/lib/cart';
import { formatTimeOfDay } from '@/lib/format/time';
import { fieldId, useFieldError, type CheckoutForm } from '../../form';
import { paymentProviders } from '../../payments';
import type { FieldErrors } from '../../schema';
import styles from './ReviewFields.module.scss';

export type ReviewFieldsProps = {
  form: CheckoutForm;
  errors: FieldErrors;
  onAcceptTerms: (accepted: boolean) => void;
  onEdit: (step: number) => void;
};

function Block({
  title,
  onEdit,
  editLabel,
  editAriaLabel,
  children,
}: {
  title: string;
  onEdit: () => void;
  editLabel: string;
  editAriaLabel: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.reviewFieldsBlock}>
      <div className={styles.reviewFieldsBlockHeader}>
        <h3 className={styles.reviewFieldsBlockTitle}>{title}</h3>
        <Button variant="link" size="sm" onClick={onEdit} aria-label={editAriaLabel}>
          {editLabel}
        </Button>
      </div>
      <div className={styles.reviewFieldsBlockBody}>{children}</div>
    </section>
  );
}

/** Step 3: read-back of everything entered, payment method and terms. */
export function ReviewFields({ form, errors, onAcceptTerms, onEdit }: ReviewFieldsProps) {
  const locale = useLocale();
  const t = useTranslations('checkout');
  const errorFor = useFieldError(errors);
  const { customer, delivery } = form;
  const zone = findZone(siteConfig.delivery.zones, delivery.zoneId);
  const slot = siteConfig.delivery.timeSlots.find((candidate) => candidate.id === delivery.slotId);
  const recipientName = delivery.sendToSelf ? customer.fullName : delivery.recipientName;
  const recipientPhone = delivery.sendToSelf ? customer.phone : delivery.recipientPhone;

  return (
    <>
      <div className={styles.reviewFieldsBlocks}>
        <Block
          title={t('steps.customer')}
          editLabel={t('edit')}
          editAriaLabel={t('editSection', { section: t('steps.customer') })}
          onEdit={() => onEdit(0)}
        >
          <p>{customer.fullName}</p>
          <p>{customer.phone}</p>
          {customer.email && <p>{customer.email}</p>}
        </Block>

        <Block
          title={t('steps.delivery')}
          editLabel={t('edit')}
          editAriaLabel={t('editSection', { section: t('steps.delivery') })}
          onEdit={() => onEdit(1)}
        >
          {delivery.date && slot && (
            <p className={styles.reviewFieldsStrong}>
              {formatDeliveryDate(delivery.date, intlLocale[locale])},{' '}
              {formatTimeOfDay(slot.start, locale)} – {formatTimeOfDay(slot.end, locale)}
            </p>
          )}
          <p>
            {delivery.address}
            {zone && ` — ${zone.name[locale]}`}
          </p>
          {delivery.instructions && (
            <p className={styles.reviewFieldsMuted}>{delivery.instructions}</p>
          )}
          <p>{t('review.recipientLine', { name: recipientName, phone: recipientPhone })}</p>
        </Block>

        <Block
          title={t('review.card')}
          editLabel={t('edit')}
          editAriaLabel={t('editSection', { section: t('review.card') })}
          onEdit={() => onEdit(1)}
        >
          {delivery.giftMessage ? (
            <blockquote className={styles.reviewFieldsMessage}>{delivery.giftMessage}</blockquote>
          ) : (
            <p className={styles.reviewFieldsMuted}>{t('review.noMessage')}</p>
          )}
          <p className={styles.reviewFieldsMuted}>
            {delivery.anonymous
              ? t('review.anonymous')
              : t('review.signed', { name: customer.fullName })}
          </p>
        </Block>
      </div>

      <RadioGroup
        legend={t('payment.legend')}
        variant="card"
        value={paymentProviders[0]?.id}
        options={paymentProviders.map((provider) => ({
          value: provider.id,
          label: t(`payment.${provider.id}.title`),
          description: t(`payment.${provider.id}.description`),
        }))}
      />

      <div data-field="acceptTerms">
        <Checkbox
          id={fieldId('acceptTerms')}
          label={t('review.terms')}
          required
          checked={form.acceptTerms}
          error={errorFor('acceptTerms')}
          onChange={(event) => onAcceptTerms(event.target.checked)}
        />
      </div>
    </>
  );
}
