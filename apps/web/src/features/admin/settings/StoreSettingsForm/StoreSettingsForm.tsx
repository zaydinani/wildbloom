'use client';

import type { FormEvent } from 'react';
import type { AdminStoreSettings } from '@wildbloom/shared';
import { useLocale, useTranslations } from 'next-intl';
import { FormField } from '@/components/admin';
import { Alert, Button, Checkbox, IconButton, Input, useToast } from '@/components/ui';
import type { Locale } from '@/i18n/locales';
import { useRouter } from '@/i18n/navigation';
import { weekdayName } from '@/lib/format/hours';
import { toggleId } from '../../products/productFormValues';
import { useAdminClient } from '../../useAdminClient';
import { useAdminForm } from '../../useAdminForm';
import {
  storeToValues,
  valuesToStoreSettings,
  weekdays,
  type StoreSettingsValues,
} from '../settingsForm';
import formStyles from '../../adminForm.module.scss';
import styles from './StoreSettingsForm.module.scss';

export type StoreSettingsFormProps = { settings: AdminStoreSettings };

type HoursRow = StoreSettingsValues['openingHours'][number];

/**
 * The shop's details shown in the storefront (footer, contact page, JSON-LD,
 * WhatsApp links): name, city, address, phone, WhatsApp, email, opening hours.
 */
export function StoreSettingsForm({ settings }: StoreSettingsFormProps) {
  const t = useTranslations('admin.settings');
  const tForm = useTranslations('admin.form');
  const locale = useLocale() as Locale;
  const client = useAdminClient();
  const router = useRouter();
  const { toast } = useToast();
  const form = useAdminForm({ initial: storeToValues(settings), check: valuesToStoreSettings });
  const { values, setValues, fieldError } = form;
  const set = (changes: Partial<StoreSettingsValues>) =>
    setValues((current) => ({ ...current, ...changes }));
  const setHours = (index: number, changes: Partial<HoursRow>) =>
    set({
      openingHours: values.openingHours.map((row, position) =>
        position === index ? { ...row, ...changes } : row,
      ),
    });

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await form.submit(async (input) => {
      const { settings: next } = await client.put<{ settings: AdminStoreSettings }>(
        '/admin/settings',
        input,
      );
      form.reset(storeToValues(next));
      toast({ variant: 'success', title: tForm('saved') });
      router.refresh();
    });
  };

  return (
    <form className={formStyles.adminForm} onSubmit={save} noValidate>
      {(form.serverError || form.hasErrors) && (
        <Alert variant="danger" title={tForm('errorsTitle')}>
          {form.serverError ? tForm(`errors.${form.serverError}`) : tForm('fixErrors')}
        </Alert>
      )}

      <section className={formStyles.adminFormSection} aria-labelledby="settings-shop">
        <h2 id="settings-shop" className={formStyles.adminFormHeading}>
          {t('shop')}
        </h2>
        <Input
          id="settings-shop-name"
          label={t('shopName')}
          required
          maxLength={80}
          value={values.shopName}
          error={fieldError('shopName')}
          onChange={(event) => set({ shopName: event.target.value })}
        />
        <div className={formStyles.adminFormRow}>
          {(['fr', 'en'] as const).map((code) => (
            <Input
              key={code}
              id={`settings-city-${code}`}
              label={t('city', { language: tForm(`locales.${code}`) })}
              required
              maxLength={80}
              value={values.city[code]}
              error={fieldError(`city.${code}`)}
              onChange={(event) => set({ city: { ...values.city, [code]: event.target.value } })}
            />
          ))}
        </div>
        <p className={formStyles.adminFormHint}>{t('cityHint')}</p>
        <div className={formStyles.adminFormRow}>
          <Input
            id="settings-street"
            label={t('streetAddress')}
            required
            maxLength={200}
            value={values.streetAddress}
            error={fieldError('streetAddress')}
            onChange={(event) => set({ streetAddress: event.target.value })}
          />
          <Input
            id="settings-postal-code"
            label={t('postalCode')}
            maxLength={20}
            value={values.postalCode}
            error={fieldError('postalCode')}
            onChange={(event) => set({ postalCode: event.target.value })}
          />
        </div>
      </section>

      <section className={formStyles.adminFormSection} aria-labelledby="settings-contact">
        <h2 id="settings-contact" className={formStyles.adminFormHeading}>
          {t('contact')}
        </h2>
        <div className={formStyles.adminFormRow}>
          <Input
            id="settings-phone"
            type="tel"
            dir="ltr"
            label={t('phone')}
            required
            value={values.phone}
            error={fieldError('phone')}
            onChange={(event) => set({ phone: event.target.value })}
          />
          <Input
            id="settings-whatsapp"
            type="tel"
            dir="ltr"
            label={t('whatsapp')}
            hint={t('whatsappHint')}
            required
            value={values.whatsappNumber}
            error={fieldError('whatsappNumber')}
            onChange={(event) => set({ whatsappNumber: event.target.value })}
          />
        </div>
        <Input
          id="settings-email"
          type="email"
          dir="ltr"
          label={t('email')}
          required
          value={values.email}
          error={fieldError('email')}
          onChange={(event) => set({ email: event.target.value })}
        />
        <Input
          id="settings-order-email"
          type="email"
          dir="ltr"
          label={t('orderEmail')}
          hint={t('orderEmailHint')}
          value={values.orderEmail}
          error={fieldError('orderEmail')}
          onChange={(event) => set({ orderEmail: event.target.value })}
        />
      </section>

      <section className={formStyles.adminFormSection} aria-labelledby="settings-hours">
        <h2 id="settings-hours" className={formStyles.adminFormHeading}>
          {t('hours.title')}
        </h2>
        <p className={formStyles.adminFormHint}>{t('hours.hint')}</p>
        {fieldError('openingHours') && (
          <p className={styles.storeSettingsFormError} role="alert">
            {fieldError('openingHours')}
          </p>
        )}
        <ol className={styles.storeSettingsFormHours}>
          {values.openingHours.map((row, index) => (
            <li key={index} className={styles.storeSettingsFormHoursRow}>
              <FormField
                legend={t('hours.days', { row: index + 1 })}
                error={fieldError(`openingHours.${index}.days`)}
                layout="grid"
                className={styles.storeSettingsFormDays}
              >
                {weekdays.map((day) => (
                  <Checkbox
                    key={day}
                    id={`settings-hours-${index}-${day}`}
                    label={weekdayName(day, locale)}
                    checked={row.days.includes(day)}
                    onChange={(event) =>
                      setHours(index, {
                        days: toggleId(row.days, day, event.target.checked) as HoursRow['days'],
                      })
                    }
                  />
                ))}
              </FormField>
              <div className={styles.storeSettingsFormTimes}>
                <Input
                  id={`settings-hours-${index}-opens`}
                  type="time"
                  size="sm"
                  label={t('hours.opens')}
                  value={row.opens}
                  error={fieldError(`openingHours.${index}.opens`)}
                  onChange={(event) => setHours(index, { opens: event.target.value })}
                />
                <Input
                  id={`settings-hours-${index}-closes`}
                  type="time"
                  size="sm"
                  label={t('hours.closes')}
                  value={row.closes}
                  error={fieldError(`openingHours.${index}.closes`)}
                  onChange={(event) => setHours(index, { closes: event.target.value })}
                />
                <IconButton
                  icon="trash"
                  size="sm"
                  label={t('hours.remove', { row: index + 1 })}
                  onClick={() =>
                    set({
                      openingHours: values.openingHours.filter((_, position) => position !== index),
                    })
                  }
                />
              </div>
            </li>
          ))}
        </ol>
        <div>
          <Button
            variant="outline"
            size="sm"
            iconStart="plus"
            disabled={values.openingHours.length >= 14}
            onClick={() =>
              set({
                openingHours: [
                  ...values.openingHours,
                  { days: [], opens: '09:00', closes: '19:00' },
                ],
              })
            }
          >
            {t('hours.add')}
          </Button>
        </div>
      </section>

      <div className={formStyles.adminFormFooter}>
        {form.dirty && <p className={formStyles.adminFormHint}>{tForm('unsaved')}</p>}
        <Button type="submit" loading={form.busy === 'save'} disabled={form.busy !== null}>
          {tForm('save')}
        </Button>
      </div>
    </form>
  );
}
