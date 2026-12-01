'use client';

import type { FormEvent } from 'react';
import type { AdminDeliverySettings } from '@wildbloom/shared';
import { useLocale, useTranslations } from 'next-intl';
import { FormField } from '@/components/admin';
import { Alert, Button, Checkbox, Input, useToast } from '@/components/ui';
import type { Locale } from '@/i18n/locales';
import { useRouter } from '@/i18n/navigation';
import { weekdayName } from '@/lib/format/hours';
import { toggleId } from '../../products/productFormValues';
import { useAdminClient } from '../../useAdminClient';
import { useAdminForm } from '../../useAdminForm';
import {
  deliveryToValues,
  valuesToDeliveryRules,
  weekdays,
  type DeliveryRulesValues,
} from '../settingsForm';
import styles from '../../adminForm.module.scss';

export type DeliveryRulesFormProps = { settings: AdminDeliverySettings };

/**
 * The city-wide delivery fee, the free-delivery threshold and the scheduling
 * rules (same-day cutoff, how far ahead, preparation time, closed days).
 * Saved rules reach checkout as soon as the storefront refreshes its cache.
 */
export function DeliveryRulesForm({ settings }: DeliveryRulesFormProps) {
  const t = useTranslations('admin.delivery');
  const tForm = useTranslations('admin.form');
  const locale = useLocale() as Locale;
  const client = useAdminClient();
  const router = useRouter();
  const { toast } = useToast();
  const { currency } = settings;
  const form = useAdminForm({
    initial: deliveryToValues(settings, locale),
    check: (values: DeliveryRulesValues) => valuesToDeliveryRules(values, currency),
  });
  const { values, setValues, fieldError } = form;
  const set = (changes: Partial<DeliveryRulesValues>) =>
    setValues((current) => ({ ...current, ...changes }));

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await form.submit(async (input) => {
      const next = await client.put<AdminDeliverySettings>('/admin/delivery', input);
      form.reset(deliveryToValues(next, locale));
      toast({ variant: 'success', title: tForm('saved') });
      router.refresh();
    });
  };

  return (
    <form className={styles.adminFormSection} onSubmit={save} noValidate aria-labelledby="rules">
      <h2 id="rules" className={styles.adminFormHeading}>
        {t('rules.title')}
      </h2>
      {(form.serverError || form.hasErrors) && (
        <Alert variant="danger" title={tForm('errorsTitle')}>
          {form.serverError ? tForm(`errors.${form.serverError}`) : tForm('fixErrors')}
        </Alert>
      )}

      <div className={styles.adminFormRow}>
        <Input
          id="delivery-fee"
          label={t('rules.fee', { currency })}
          hint={t('rules.feeHint')}
          inputMode="decimal"
          required
          value={values.fee}
          error={fieldError('fee')}
          onChange={(event) => set({ fee: event.target.value })}
        />
        <div className={styles.adminFormFields}>
          <Checkbox
            id="delivery-free-enabled"
            label={t('rules.freeEnabled')}
            checked={values.freeEnabled}
            onChange={(event) => set({ freeEnabled: event.target.checked })}
          />
          {values.freeEnabled && (
            <Input
              id="delivery-free-above"
              label={t('rules.freeAbove', { currency })}
              inputMode="decimal"
              required
              value={values.freeAbove}
              error={fieldError('freeAbove')}
              onChange={(event) => set({ freeAbove: event.target.value })}
            />
          )}
        </div>
      </div>

      <div className={styles.adminFormRow}>
        <Input
          id="delivery-cutoff"
          type="time"
          label={t('rules.cutoff')}
          hint={t('rules.cutoffHint')}
          required
          value={values.sameDayCutoff}
          error={fieldError('sameDayCutoff')}
          onChange={(event) => set({ sameDayCutoff: event.target.value })}
        />
        <Input
          id="delivery-lead-time"
          label={t('rules.leadTime')}
          hint={t('rules.leadTimeHint')}
          inputMode="numeric"
          value={values.leadTimeMinutes}
          error={fieldError('leadTimeMinutes')}
          onChange={(event) => set({ leadTimeMinutes: event.target.value })}
        />
        <Input
          id="delivery-days-ahead"
          label={t('rules.maxDaysAhead')}
          hint={t('rules.maxDaysAheadHint')}
          inputMode="numeric"
          value={values.maxDaysAhead}
          error={fieldError('maxDaysAhead')}
          onChange={(event) => set({ maxDaysAhead: event.target.value })}
        />
      </div>

      <FormField
        legend={t('rules.closedDays')}
        hint={t('rules.closedDaysHint')}
        error={fieldError('closedDays')}
        layout="grid"
      >
        {weekdays.map((day) => (
          <Checkbox
            key={day}
            id={`delivery-closed-${day}`}
            label={weekdayName(day, locale, 'long')}
            checked={values.closedDays.includes(day)}
            onChange={(event) =>
              set({
                closedDays: toggleId(
                  values.closedDays,
                  day,
                  event.target.checked,
                ) as typeof values.closedDays,
              })
            }
          />
        ))}
      </FormField>

      <div className={styles.adminFormToolbar}>
        <Button type="submit" loading={form.busy === 'save'} disabled={form.busy !== null}>
          {t('rules.save')}
        </Button>
        {form.dirty && <p className={styles.adminFormHint}>{tForm('unsaved')}</p>}
      </div>
    </form>
  );
}
