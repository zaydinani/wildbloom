'use client';

import { useState, type FormEvent } from 'react';
import type { AdminTaxonomyItem, TaxonomyKind, UploadedImage } from '@wildbloom/shared';
import { slugify } from '@wildbloom/shared';
import { useLocale, useTranslations } from 'next-intl';
import { ConfirmDialog, ImageUploader, Tabs } from '@/components/admin';
import { Alert, Button, Input, Textarea, useToast } from '@/components/ui';
import type { Locale } from '@/i18n/locales';
import { getPathname, useRouter } from '@/i18n/navigation';
import { formErrorCode } from '../../formErrors';
import { useAdminClient } from '../../useAdminClient';
import { useAdminForm } from '../../useAdminForm';
import {
  catalogLocaleHasErrors,
  catalogLocales,
  emptyTaxonomyValues,
  taxonomyToValues,
  uploaderAltErrors,
  valuesToTaxonomyInput,
  type TaxonomyFormValues,
} from '../catalogForm';
import styles from '../../adminForm.module.scss';

export type TaxonomyFormProps = {
  kind: TaxonomyKind;
  /** The saved item; absent when creating one. */
  item?: AdminTaxonomyItem;
};

const shopPath = {
  categories: '/shop',
  occasions: '/occasions/[slug]',
} as const;

/**
 * Create or edit a category or an occasion: name, address, description per
 * language, one photo with its alt text, display order. One still used by
 * products can't be deleted (the API says how many use it).
 */
export function TaxonomyForm({ kind, item: initialItem }: TaxonomyFormProps) {
  const t = useTranslations('admin.catalog');
  const tForm = useTranslations('admin.form');
  const locale = useLocale() as Locale;
  const client = useAdminClient();
  const router = useRouter();
  const { toast } = useToast();
  const [item, setItem] = useState(initialItem);
  const [tab, setTab] = useState<string>(locale);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // A new item's slug follows its name until someone edits the slug.
  const [slugTouched, setSlugTouched] = useState({ fr: Boolean(item), en: Boolean(item) });
  const form = useAdminForm<TaxonomyFormValues, ReturnType<typeof valuesToTaxonomyInput>['input']>({
    initial: item ? taxonomyToValues(item) : emptyTaxonomyValues(),
    check: valuesToTaxonomyInput,
  });
  const { values, setValues, fieldError, errors } = form;
  const base = `/admin/${kind}` as const;

  const setText = (
    code: (typeof catalogLocales)[number],
    field: 'name' | 'slug' | 'description',
    value: string,
  ) =>
    setValues((current) => {
      const text = { ...current.translations[code], [field]: value };
      if (field === 'name' && !slugTouched[code]) text.slug = slugify(value);
      return { ...current, translations: { ...current.translations, [code]: text } };
    });

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const ok = await form.submit(
      async (input) => {
        const { item: next } = item
          ? await client.put<{ item: AdminTaxonomyItem }>(`${base}/${item.id}`, input)
          : await client.post<{ item: AdminTaxonomyItem }>(base, input);
        setItem(next);
        form.reset(taxonomyToValues(next));
        setSlugTouched({ fr: true, en: true });
        toast({ variant: 'success', title: item ? tForm('saved') : t('created') });
        if (item) router.refresh();
        else router.replace({ pathname: `${base}/[id]`, params: { id: next.id } });
      },
      (error) => {
        const details = error.details as { locale?: string } | undefined;
        return error.code === 'SLUG_TAKEN' && details?.locale
          ? `translations.${details.locale}.slug`
          : null;
      },
    );
    if (!ok) {
      const first = catalogLocales.find((code) => catalogLocaleHasErrors(form.errors, code));
      if (first) setTab(first);
    }
  };

  const remove = () =>
    form.run('delete', async () => {
      try {
        await client.delete(`${base}/${item!.id}`);
      } finally {
        setConfirmDelete(false);
      }
      form.markSaved();
      toast({ variant: 'success', title: t('deleted') });
      router.replace(base);
    });

  const shopHref =
    item && kind === 'occasions'
      ? getPathname({
          href: { pathname: shopPath.occasions, params: { slug: item.translations[locale].slug } },
          locale,
        })
      : item
        ? getPathname({
            href: { pathname: shopPath.categories, query: { category: item.id } },
            locale,
          })
        : null;

  return (
    <form className={styles.adminForm} onSubmit={save} noValidate>
      {item && (
        <div className={styles.adminFormToolbar}>
          {shopHref && (
            <a href={shopHref} target="_blank" rel="noopener">
              {t('viewInShop')}
            </a>
          )}
          <Button
            variant="ghost"
            iconStart="trash"
            disabled={form.busy !== null}
            onClick={() => setConfirmDelete(true)}
          >
            {tForm('delete')}
          </Button>
          <p className={styles.adminFormHint}>{t('usedBy', { count: item.productCount })}</p>
        </div>
      )}

      {(form.serverError || form.hasErrors) && (
        <Alert variant="danger" title={tForm('errorsTitle')}>
          {form.serverError === 'IN_USE'
            ? t('inUse', { count: item?.productCount ?? 0 })
            : form.serverError
              ? tForm(`errors.${form.serverError}`)
              : tForm('fixErrors')}
        </Alert>
      )}

      <section className={styles.adminFormSection} aria-labelledby="taxonomy-texts">
        <h2 id="taxonomy-texts" className={styles.adminFormHeading}>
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
                  id={`taxonomy-${code}-name`}
                  label={t('name')}
                  required
                  maxLength={80}
                  value={values.translations[code].name}
                  error={fieldError(`translations.${code}.name`)}
                  onChange={(event) => setText(code, 'name', event.target.value)}
                />
                <Input
                  id={`taxonomy-${code}-slug`}
                  label={t('slug')}
                  hint={t('slugHint')}
                  maxLength={80}
                  dir="ltr"
                  value={values.translations[code].slug}
                  error={fieldError(`translations.${code}.slug`)}
                  onChange={(event) => {
                    setSlugTouched((current) => ({ ...current, [code]: true }));
                    setText(code, 'slug', event.target.value);
                  }}
                />
                <Textarea
                  id={`taxonomy-${code}-description`}
                  label={t('description')}
                  rows={3}
                  maxLength={500}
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

      <section className={styles.adminFormSection} aria-labelledby="taxonomy-photo">
        <h2 id="taxonomy-photo" className={styles.adminFormHeading}>
          {t('photo')}
        </h2>
        <p className={styles.adminFormHint}>{t('photoHint')}</p>
        <CatalogPhoto
          images={values.images}
          onChange={(images) => setValues((current) => ({ ...current, images }))}
          error={fieldError('images')}
          altErrors={uploaderAltErrors(errors, (key) => tForm(`fieldErrors.${key}`))}
        />
        <Input
          id="taxonomy-sort-order"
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

      <div className={styles.adminFormFooter}>
        {form.dirty && <p className={styles.adminFormHint}>{tForm('unsaved')}</p>}
        <Button type="submit" loading={form.busy === 'save'} disabled={form.busy !== null}>
          {item ? tForm('save') : t('create')}
        </Button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={t('deleteTitle')}
        description={t('deleteText')}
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

/** One photo with its alt text per language, sent through the upload endpoint. */
export function CatalogPhoto({
  images,
  onChange,
  error,
  altErrors,
}: {
  images: { url: string; alt: Record<string, string> }[];
  onChange: (images: { url: string; alt: Record<string, string> }[]) => void;
  error?: string;
  altErrors: Record<string, string>;
}) {
  const tForm = useTranslations('admin.form');
  const client = useAdminClient();
  return (
    <ImageUploader
      images={images}
      onChange={onChange}
      maxImages={1}
      upload={async (file) => (await client.upload<UploadedImage>('/admin/uploads', file)).url}
      errorMessage={(caught) => tForm(`errors.${formErrorCode(caught)}`)}
      altLocales={catalogLocales.map((code) => ({ code, label: tForm(`locales.${code}`) }))}
      error={error}
      altErrors={altErrors}
      labels={{
        dropzone: tForm('uploader.dropzone'),
        choose: tForm('uploader.choose'),
        uploading: tForm('uploader.uploading'),
        main: tForm('uploader.main'),
        moveUp: tForm('uploader.moveUp'),
        moveDown: tForm('uploader.moveDown'),
        remove: tForm('uploader.remove'),
        alt: (language) => tForm('uploader.alt', { language }),
        errorTitle: tForm('errorsTitle'),
      }}
    />
  );
}
