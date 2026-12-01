'use client';

import { useState, type FormEvent } from 'react';
import type { AdminAddOn } from '@wildbloom/shared';
import { useLocale, useTranslations } from 'next-intl';
import { ConfirmDialog, Tabs } from '@/components/admin';
import { Alert, Button, Checkbox, Input, Textarea, useToast } from '@/components/ui';
import type { Locale } from '@/i18n/locales';
import { useRouter } from '@/i18n/navigation';
import { useAdminClient } from '../../useAdminClient';
import { useAdminForm } from '../../useAdminForm';
import {
  addOnToValues,
  catalogLocaleHasErrors,
  catalogLocales,
  emptyAddOnValues,
  uploaderAltErrors,
  valuesToAddOnInput,
  type AddOnFormValues,
} from '../catalogForm';
import { CatalogPhoto } from '../TaxonomyForm';
import styles from '../../adminForm.module.scss';

export type AddOnFormProps = {
  /** The saved add-on; absent when creating one. */
  addOn?: AdminAddOn;
  currency: string;
};

/**
 * Create or edit an add-on (vase, chocolates…): name and description per
 * language, price in the shop's currency, photo, visibility, order. One still
 * offered by products can't be deleted; switching it off hides it instead.
 */
export function AddOnForm({ addOn: initialAddOn, currency }: AddOnFormProps) {
  const t = useTranslations('admin.catalog');
  const tForm = useTranslations('admin.form');
  const locale = useLocale() as Locale;
  const client = useAdminClient();
  const router = useRouter();
  const { toast } = useToast();
  const [addOn, setAddOn] = useState(initialAddOn);
  const [tab, setTab] = useState<string>(locale);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const form = useAdminForm({
    initial: addOn ? addOnToValues(addOn, locale) : emptyAddOnValues(),
    check: (values: AddOnFormValues) => valuesToAddOnInput(values, currency),
  });
  const { values, setValues, fieldError, errors } = form;

  const setText = (
    code: (typeof catalogLocales)[number],
    field: 'name' | 'description',
    value: string,
  ) =>
    setValues((current) => ({
      ...current,
      translations: {
        ...current.translations,
        [code]: { ...current.translations[code], [field]: value },
      },
    }));

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const ok = await form.submit(async (input) => {
      const { item: next } = addOn
        ? await client.put<{ item: AdminAddOn }>(`/admin/add-ons/${addOn.id}`, input)
        : await client.post<{ item: AdminAddOn }>('/admin/add-ons', input);
      setAddOn(next);
      form.reset(addOnToValues(next, locale));
      toast({ variant: 'success', title: addOn ? tForm('saved') : t('created') });
      if (addOn) router.refresh();
      else router.replace({ pathname: '/admin/add-ons/[id]', params: { id: next.id } });
    });
    if (!ok) {
      const first = catalogLocales.find((code) => catalogLocaleHasErrors(form.errors, code));
      if (first) setTab(first);
    }
  };

  const remove = () =>
    form.run('delete', async () => {
      try {
        await client.delete(`/admin/add-ons/${addOn!.id}`);
      } finally {
        setConfirmDelete(false);
      }
      form.markSaved();
      toast({ variant: 'success', title: t('deleted') });
      router.replace('/admin/add-ons');
    });

  return (
    <form className={styles.adminForm} onSubmit={save} noValidate>
      {addOn && (
        <div className={styles.adminFormToolbar}>
          <Button
            variant="ghost"
            iconStart="trash"
            disabled={form.busy !== null}
            onClick={() => setConfirmDelete(true)}
          >
            {tForm('delete')}
          </Button>
          <p className={styles.adminFormHint}>{t('offeredBy', { count: addOn.productCount })}</p>
        </div>
      )}

      {(form.serverError || form.hasErrors) && (
        <Alert variant="danger" title={tForm('errorsTitle')}>
          {form.serverError === 'IN_USE'
            ? t('addOnInUse', { count: addOn?.productCount ?? 0 })
            : form.serverError
              ? tForm(`errors.${form.serverError}`)
              : tForm('fixErrors')}
        </Alert>
      )}

      <section className={styles.adminFormSection} aria-labelledby="add-on-texts">
        <h2 id="add-on-texts" className={styles.adminFormHeading}>
          {t('texts')}
        </h2>
        <Tabs
          label={t('texts')}
          value={tab}
          onChange={setTab}
          flaggedLabel={tForm('tabHasErrors')}
          tabs={catalogLocales.map((code) => ({
            id: code,
            label: tForm(`locales.${code}`),
            flagged: catalogLocaleHasErrors(errors, code),
            content: (
              <div className={styles.adminFormFields}>
                <Input
                  id={`add-on-${code}-name`}
                  label={t('name')}
                  required
                  maxLength={80}
                  value={values.translations[code].name}
                  error={fieldError(`translations.${code}.name`)}
                  onChange={(event) => setText(code, 'name', event.target.value)}
                />
                <Textarea
                  id={`add-on-${code}-description`}
                  label={t('description')}
                  rows={3}
                  maxLength={300}
                  showCount
                  value={values.translations[code].description}
                  error={fieldError(`translations.${code}.description`)}
                  onChange={(event) => setText(code, 'description', event.target.value)}
                />
              </div>
            ),
          }))}
        />
      </section>

      <section className={styles.adminFormSection} aria-labelledby="add-on-details">
        <h2 id="add-on-details" className={styles.adminFormHeading}>
          {t('details')}
        </h2>
        <Input
          id="add-on-price"
          className={styles.adminFormNarrow}
          label={t('price', { currency })}
          hint={t('priceHint')}
          inputMode="decimal"
          required
          value={values.price}
          error={fieldError('price')}
          onChange={(event) => setValues((current) => ({ ...current, price: event.target.value }))}
        />
        <Checkbox
          id="add-on-active"
          label={t('active')}
          hint={t('activeHint')}
          checked={values.active}
          onChange={(event) =>
            setValues((current) => ({ ...current, active: event.target.checked }))
          }
        />
        <Input
          id="add-on-sort-order"
          className={styles.adminFormNarrow}
          label={t('sortOrder')}
          hint={t('sortOrderHint')}
          inputMode="numeric"
          value={values.sortOrder}
          error={fieldError('sortOrder')}
          onChange={(event) =>
            setValues((current) => ({ ...current, sortOrder: event.target.value }))
          }
        />
      </section>

      <section className={styles.adminFormSection} aria-labelledby="add-on-photo">
        <h2 id="add-on-photo" className={styles.adminFormHeading}>
          {t('photo')}
        </h2>
        <p className={styles.adminFormHint}>{t('photoHint')}</p>
        <CatalogPhoto
          images={values.images}
          onChange={(images) => setValues((current) => ({ ...current, images }))}
          error={fieldError('images')}
          altErrors={uploaderAltErrors(errors, (key) => tForm(`fieldErrors.${key}`))}
        />
      </section>

      <div className={styles.adminFormFooter}>
        {form.dirty && <p className={styles.adminFormHint}>{tForm('unsaved')}</p>}
        <Button type="submit" loading={form.busy === 'save'} disabled={form.busy !== null}>
          {addOn ? tForm('save') : t('createAddOn')}
        </Button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={t('deleteAddOnTitle')}
        description={t('deleteAddOnText')}
        confirmLabel={t('deleteConfirm')}
        cancelLabel={tForm('cancel')}
        closeLabel={tForm('close')}
        tone="danger"
        busy={form.busy === 'delete'}
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
    </form>
  );
}
