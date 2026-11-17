'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  productBadgeTags,
  slugify,
  variantSizes,
  type AdminProduct,
  type UploadedImage,
  type VariantSize,
} from '@wildbloom/shared';
import { useLocale, useTranslations } from 'next-intl';
import { ConfirmDialog, FormField, ImageUploader, Tabs } from '@/components/admin';
import { Alert, Button, Checkbox, Input, Textarea, useToast } from '@/components/ui';
import type { Locale } from '@/i18n/locales';
import { getPathname, useRouter } from '@/i18n/navigation';
import { AdminApiError } from '@/lib/admin-api';
import { useAdminClient } from '../../useAdminClient';
import { useUnsavedChanges } from '../../useUnsavedChanges';
import { productActionError, type ProductActionError } from '../productErrors';
import {
  emptyProductValues,
  formLocales,
  hasLocaleErrors,
  productToValues,
  toggleId,
  valuesToInput,
  type FieldErrors,
  type ProductFormValues,
  type TranslationValues,
} from '../productFormValues';
import styles from './ProductForm.module.scss';

type Option = { id: string; name: string };

export type ProductFormProps = {
  /** The saved product; absent when creating one. */
  product?: AdminProduct;
  currency: string;
  options: {
    categories: Option[];
    occasions: Option[];
    flowerTypes: Option[];
    colors: Option[];
    /** Add-ons with their price already formatted. */
    addOns: (Option & { price: string })[];
  };
};

type LinkField = 'categoryIds' | 'occasionIds' | 'flowerTypeIds' | 'colorIds' | 'addOnIds';

/**
 * Create or edit a product: texts per language (tabs), sizes and prices,
 * images, catalogue links, visibility. Checked with the API's own schema
 * before sending; leaving with unsaved changes asks first.
 */
export function ProductForm({ product: initialProduct, currency, options }: ProductFormProps) {
  const t = useTranslations('admin.products');
  const locale = useLocale() as Locale;
  const client = useAdminClient();
  const router = useRouter();
  const { toast } = useToast();

  const [product, setProduct] = useState(initialProduct);
  const [saved, setSaved] = useState(() =>
    product ? productToValues(product, locale) : emptyProductValues(),
  );
  const [values, setValues] = useState(saved);
  // A new product's slug follows its name until someone edits the slug.
  const [slugTouched, setSlugTouched] = useState({ fr: Boolean(product), en: Boolean(product) });
  const [tab, setTab] = useState<string>(locale);
  // After a first save attempt, errors follow the values as they're corrected.
  const [submitted, setSubmitted] = useState(false);
  const [takenSlug, setTakenSlug] = useState<{ locale: 'fr' | 'en'; slug: string } | null>(null);
  const [serverError, setServerError] = useState<ProductActionError | null>(null);
  const [busy, setBusy] = useState<'save' | 'archive' | 'delete' | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const dirty = useMemo(() => JSON.stringify(values) !== JSON.stringify(saved), [values, saved]);
  useUnsavedChanges(dirty && busy === null, t('form.unsavedConfirm'));

  const errors = useMemo<FieldErrors>(() => {
    const found = submitted ? (valuesToInput(values, currency).errors ?? {}) : {};
    if (takenSlug && values.translations[takenSlug.locale].slug === takenSlug.slug) {
      found[`translations.${takenSlug.locale}.slug`] = 'slugTaken';
    }
    return found;
  }, [submitted, values, currency, takenSlug]);

  const fieldError = (path: string) => {
    const key = errors[path];
    return key ? t(`fieldErrors.${key}`) : undefined;
  };

  const update = (changes: Partial<ProductFormValues>) =>
    setValues((current) => ({ ...current, ...changes }));

  const setTranslation = (
    code: (typeof formLocales)[number],
    field: keyof TranslationValues,
    value: string,
  ) =>
    setValues((current) => {
      const translation = { ...current.translations[code], [field]: value };
      if (field === 'name' && !slugTouched[code]) translation.slug = slugify(value);
      return { ...current, translations: { ...current.translations, [code]: translation } };
    });

  const setVariant = (
    size: VariantSize,
    changes: Partial<ProductFormValues['variants'][VariantSize]>,
  ) =>
    setValues((current) => ({
      ...current,
      variants: { ...current.variants, [size]: { ...current.variants[size], ...changes } },
    }));

  const toggleLink = (field: LinkField, id: string, checked: boolean) =>
    setValues((current) => ({ ...current, [field]: toggleId(current[field], id, checked) }));

  const afterSave = (next: AdminProduct) => {
    const nextValues = productToValues(next, locale);
    setProduct(next);
    setSaved(nextValues);
    setValues(nextValues);
    setSlugTouched({ fr: true, en: true });
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);
    setSubmitted(true);
    const result = valuesToInput(values, currency);
    if (result.errors) {
      const firstLocale = formLocales.find((code) => hasLocaleErrors(result.errors, code));
      if (firstLocale) setTab(firstLocale);
      return;
    }
    setBusy('save');
    try {
      const response = product
        ? await client.put<{ product: AdminProduct }>(`/admin/products/${product.id}`, result.input)
        : await client.post<{ product: AdminProduct }>('/admin/products', result.input);
      afterSave(response.product);
      setSubmitted(false);
      setTakenSlug(null);
      toast({ variant: 'success', title: product ? t('form.saved') : t('form.created') });
      if (!product) {
        router.replace({
          pathname: '/admin/products/[id]',
          params: { id: response.product.id },
        });
      } else {
        router.refresh();
      }
    } catch (caught) {
      const code = productActionError(caught);
      setServerError(code);
      if (code === 'SLUG_TAKEN' && caught instanceof AdminApiError) {
        const details = caught.details as { locale?: 'fr' | 'en'; slug?: string } | undefined;
        if (details?.locale && details.slug) {
          setTakenSlug({ locale: details.locale, slug: details.slug });
          setTab(details.locale);
        }
      }
    } finally {
      setBusy(null);
    }
  };

  const setArchived = async (archived: boolean) => {
    if (!product) return;
    setBusy('archive');
    setServerError(null);
    try {
      await client.patch(`/admin/products/${product.id}`, { active: !archived });
      const next = { ...product, active: !archived };
      setProduct(next);
      setSaved((current) => ({ ...current, active: !archived }));
      setValues((current) => ({ ...current, active: !archived }));
      toast({ variant: 'success', title: archived ? t('form.archived') : t('form.restored') });
      router.refresh();
    } catch (caught) {
      setServerError(productActionError(caught));
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!product) return;
    setBusy('delete');
    try {
      await client.delete(`/admin/products/${product.id}`);
      setSaved(values);
      toast({ variant: 'success', title: t('form.deleted') });
      router.replace('/admin/products');
    } catch (caught) {
      setServerError(productActionError(caught));
      setConfirmDelete(false);
      setBusy(null);
    }
  };

  const upload = async (file: File) =>
    (await client.upload<UploadedImage>('/admin/uploads', file)).url;

  const localeLabel = (code: string) => t(`form.locales.${code as 'fr' | 'en'}`);
  const shopHref =
    product && product.active
      ? getPathname({
          href: { pathname: '/shop/[slug]', params: { slug: product.translations[locale].slug } },
          locale,
        })
      : null;

  const linkGroup = (field: LinkField, legend: string, items: (Option & { price?: string })[]) => (
    <FormField legend={legend} layout="grid">
      {items.map((item) => (
        <Checkbox
          key={item.id}
          id={`product-${field}-${item.id}`}
          label={item.price ? `${item.name} (${item.price})` : item.name}
          checked={values[field].includes(item.id)}
          onChange={(event) => toggleLink(field, item.id, event.target.checked)}
        />
      ))}
    </FormField>
  );

  const translationTab = (code: (typeof formLocales)[number]) => {
    const translation = values.translations[code];
    const id = (field: string) => `product-${code}-${field}`;
    return (
      <div className={styles.productFormFields}>
        <Input
          id={id('name')}
          label={t('form.name')}
          required
          maxLength={120}
          value={translation.name}
          error={fieldError(`translations.${code}.name`)}
          onChange={(event) => setTranslation(code, 'name', event.target.value)}
        />
        <Input
          id={id('slug')}
          label={t('form.slug')}
          hint={t('form.slugHint')}
          maxLength={80}
          dir="ltr"
          value={translation.slug}
          error={fieldError(`translations.${code}.slug`)}
          onChange={(event) => {
            setSlugTouched((current) => ({ ...current, [code]: true }));
            setTranslation(code, 'slug', event.target.value);
          }}
        />
        <Textarea
          id={id('short')}
          label={t('form.shortDescription')}
          rows={2}
          maxLength={300}
          showCount
          value={translation.shortDescription}
          error={fieldError(`translations.${code}.shortDescription`)}
          onChange={(event) => setTranslation(code, 'shortDescription', event.target.value)}
        />
        <Textarea
          id={id('description')}
          label={t('form.description')}
          rows={6}
          maxLength={4000}
          value={translation.description}
          error={fieldError(`translations.${code}.description`)}
          onChange={(event) => setTranslation(code, 'description', event.target.value)}
        />
        <Input
          id={id('seo-title')}
          label={t('form.seoTitle')}
          hint={t('form.seoHint')}
          maxLength={70}
          value={translation.seoTitle}
          error={fieldError(`translations.${code}.seoTitle`)}
          onChange={(event) => setTranslation(code, 'seoTitle', event.target.value)}
        />
        <Textarea
          id={id('seo-description')}
          label={t('form.seoDescription')}
          rows={2}
          maxLength={170}
          showCount
          value={translation.seoDescription}
          error={fieldError(`translations.${code}.seoDescription`)}
          onChange={(event) => setTranslation(code, 'seoDescription', event.target.value)}
        />
      </div>
    );
  };

  return (
    <form className={styles.productForm} onSubmit={save} noValidate>
      {product && (
        <div className={styles.productFormToolbar}>
          {shopHref && (
            <a
              href={shopHref}
              target="_blank"
              rel="noopener"
              className={styles.productFormShopLink}
            >
              {t('form.viewInShop')}
            </a>
          )}
          {!product.active && <Alert variant="warning">{t('form.archivedNotice')}</Alert>}
          <div className={styles.productFormToolbarActions}>
            <Button
              variant="outline"
              loading={busy === 'archive'}
              disabled={busy !== null}
              onClick={() => setArchived(product.active)}
            >
              {product.active ? t('form.archive') : t('form.restore')}
            </Button>
            {!product.hasOrders && (
              <Button
                variant="ghost"
                iconStart="trash"
                disabled={busy !== null}
                onClick={() => setConfirmDelete(true)}
              >
                {t('form.delete')}
              </Button>
            )}
          </div>
          {product.hasOrders && <p className={styles.productFormHint}>{t('form.hasOrders')}</p>}
        </div>
      )}

      {(serverError || Object.keys(errors).length > 0) && (
        <Alert variant="danger" title={t('errors.title')}>
          {serverError ? t(`errors.${serverError}`) : t('form.fixErrors')}
        </Alert>
      )}

      <section className={styles.productFormSection} aria-labelledby="product-texts">
        <h2 id="product-texts" className={styles.productFormHeading}>
          {t('form.texts')}
        </h2>
        <Tabs
          label={t('form.texts')}
          value={tab}
          onChange={setTab}
          flaggedLabel={t('form.tabHasErrors')}
          tabs={formLocales.map((code) => ({
            id: code,
            label: localeLabel(code),
            flagged: hasLocaleErrors(errors, code),
            content: translationTab(code),
          }))}
        />
      </section>

      <section className={styles.productFormSection} aria-labelledby="product-sizes">
        <h2 id="product-sizes" className={styles.productFormHeading}>
          {t('form.sizes')}
        </h2>
        <p className={styles.productFormHint}>{t('form.sizesHint', { currency })}</p>
        {fieldError('variants') && (
          <p className={styles.productFormError} role="alert">
            {fieldError('variants')}
          </p>
        )}
        <div className={styles.productFormVariants}>
          {variantSizes.map((size) => {
            const variant = values.variants[size];
            return (
              <div key={size} className={styles.productFormVariant}>
                <Checkbox
                  id={`product-size-${size}`}
                  label={t(`form.sizeNames.${size}`)}
                  checked={variant.enabled}
                  onChange={(event) => setVariant(size, { enabled: event.target.checked })}
                />
                {variant.enabled && (
                  <div className={styles.productFormVariantFields}>
                    <Input
                      id={`product-price-${size}`}
                      label={t('form.price', { currency })}
                      inputMode="decimal"
                      required
                      value={variant.price}
                      error={fieldError(`variants.${size}.price`)}
                      onChange={(event) => setVariant(size, { price: event.target.value })}
                    />
                    {formLocales.map((code) => (
                      <Input
                        key={code}
                        id={`product-details-${size}-${code}`}
                        label={t('form.variantDetails', { language: localeLabel(code) })}
                        maxLength={80}
                        value={variant.details[code]}
                        error={fieldError(`variants.${size}.details.${code}`)}
                        onChange={(event) =>
                          setVariant(size, {
                            details: { ...variant.details, [code]: event.target.value },
                          })
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className={styles.productFormSection} aria-labelledby="product-images">
        <h2 id="product-images" className={styles.productFormHeading}>
          {t('form.images')}
        </h2>
        <p className={styles.productFormHint}>{t('form.imagesHint')}</p>
        <ImageUploader
          images={values.images}
          onChange={(images) => update({ images })}
          upload={upload}
          errorMessage={(error) => t(`errors.${productActionError(error)}`)}
          altLocales={formLocales.map((code) => ({ code, label: localeLabel(code) }))}
          error={fieldError('images')}
          altErrors={Object.fromEntries(
            Object.keys(errors)
              .filter((path) => /^images\.\d+\.alt\./.test(path))
              .map((path) => [path.replace(/^images\.|alt\./g, ''), fieldError(path)]),
          )}
          labels={{
            dropzone: t('form.uploader.dropzone'),
            choose: t('form.uploader.choose'),
            uploading: t('form.uploader.uploading'),
            main: t('form.uploader.main'),
            moveUp: t('form.uploader.moveUp'),
            moveDown: t('form.uploader.moveDown'),
            remove: t('form.uploader.remove'),
            alt: (language) => t('form.uploader.alt', { language }),
            errorTitle: t('errors.title'),
          }}
        />
      </section>

      <section className={styles.productFormSection} aria-labelledby="product-catalogue">
        <h2 id="product-catalogue" className={styles.productFormHeading}>
          {t('form.catalogue')}
        </h2>
        <div className={styles.productFormFields}>
          {linkGroup('categoryIds', t('form.categories'), options.categories)}
          {linkGroup('occasionIds', t('form.occasions'), options.occasions)}
          {linkGroup('flowerTypeIds', t('form.flowerTypes'), options.flowerTypes)}
          {linkGroup('colorIds', t('form.colors'), options.colors)}
          {linkGroup('addOnIds', t('form.addOns'), options.addOns)}
        </div>
      </section>

      <section className={styles.productFormSection} aria-labelledby="product-visibility">
        <h2 id="product-visibility" className={styles.productFormHeading}>
          {t('form.visibility')}
        </h2>
        <div className={styles.productFormFields}>
          <FormField legend={t('form.status')} layout="grid">
            <Checkbox
              id="product-in-stock"
              label={t('form.inStock')}
              checked={values.inStock}
              onChange={(event) => update({ inStock: event.target.checked })}
            />
            <Checkbox
              id="product-featured"
              label={t('form.featured')}
              checked={values.featured}
              onChange={(event) => update({ featured: event.target.checked })}
            />
          </FormField>
          <FormField legend={t('form.badges')} hint={t('form.badgesHint')} layout="grid">
            {productBadgeTags.map((tag) => (
              <Checkbox
                key={tag}
                id={`product-tag-${tag}`}
                label={t(`form.badgeNames.${tag}`)}
                checked={values.tags.includes(tag)}
                onChange={(event) =>
                  update({ tags: toggleId(values.tags, tag, event.target.checked) })
                }
              />
            ))}
          </FormField>
          <Input
            id="product-sort-order"
            className={styles.productFormSortOrder}
            label={t('form.sortOrder')}
            hint={t('form.sortOrderHint')}
            inputMode="numeric"
            value={values.sortOrder}
            error={fieldError('sortOrder')}
            onChange={(event) => update({ sortOrder: event.target.value })}
          />
        </div>
      </section>

      <div className={styles.productFormFooter}>
        {dirty && <p className={styles.productFormHint}>{t('form.unsaved')}</p>}
        <Button type="submit" loading={busy === 'save'} disabled={busy !== null}>
          {product ? t('form.save') : t('form.create')}
        </Button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={t('form.deleteTitle')}
        description={t('form.deleteText')}
        confirmLabel={t('form.deleteConfirm')}
        cancelLabel={t('form.deleteCancel')}
        closeLabel={t('form.close')}
        tone="danger"
        busy={busy === 'delete'}
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
    </form>
  );
}
