'use client';

import { useLocale, useTranslations } from 'next-intl';
import { OrderLineList } from '@/components/commerce';
import { Alert, buttonStyles, Icon, Stepper } from '@/components/ui';
import { useSiteConfig } from '@/lib/siteConfig/SiteConfigProvider';
import { CartSummary } from '@/features/cart/components/CartSummary';
import { Link } from '@/i18n/navigation';
import { getDeliveryFee, orderTotal } from '@/lib/cart';
import { formatMoney } from '@/lib/format/money';
import { CHECKOUT_STEPS } from '../../checkoutLogic';
import { useCheckout } from '../../useCheckout';
import { CheckoutStep } from '../CheckoutStep';
import { CustomerFields } from '../CustomerFields';
import { DeliveryFields } from '../DeliveryFields';
import { ReviewFields } from '../ReviewFields';
import styles from './CheckoutView.module.scss';

/** Three-step cash-on-delivery checkout: customer → delivery → review. */
export function CheckoutView() {
  const siteConfig = useSiteConfig();
  const locale = useLocale();
  const t = useTranslations('checkout');
  const {
    clock,
    step,
    form,
    errors,
    notice,
    placing,
    placeError,
    lines,
    subtotal,
    updateCustomer,
    updateDelivery,
    changeDate,
    setAcceptTerms,
    goTo,
    next,
    placeOrder,
  } = useCheckout();

  if (lines.length === 0 && !placing) {
    return (
      <div className={styles.checkoutViewEmpty}>
        <span className={styles.checkoutViewEmptyIcon}>
          <Icon name="bag" size="lg" />
        </span>
        <h2 className={styles.checkoutViewEmptyTitle}>{t('emptyTitle')}</h2>
        <p className={styles.checkoutViewEmptyText}>{t('emptyText')}</p>
        <Link href="/shop" className={buttonStyles({ size: 'lg' })}>
          {t('emptyAction')}
        </Link>
      </div>
    );
  }

  const total = orderTotal(subtotal, getDeliveryFee(subtotal, siteConfig.delivery));

  return (
    <div className={styles.checkoutView}>
      <div className={styles.checkoutViewMain}>
        <Stepper
          label={t('stepsLabel')}
          steps={CHECKOUT_STEPS.map((key) => t(`steps.${key}`))}
          current={step}
          onStepClick={goTo}
        />

        {notice && (
          <Alert variant="warning" title={t(`notice.${notice.kind}Title`)}>
            {notice.kind === 'removed'
              ? t('notice.removedText', { names: notice.names })
              : t('notice.pricesText')}
          </Alert>
        )}
        {placeError && (
          <Alert variant="danger" title={t('placeErrorTitle')}>
            {placeError === 'UNAVAILABLE' ? t('placeErrorText') : t(`orderErrors.${placeError}`)}
          </Alert>
        )}

        {step === 0 && (
          <CheckoutStep
            key="customer"
            title={t('customer.title')}
            description={t('customer.description')}
            onSubmit={next}
            submitLabel={t('continue')}
          >
            <CustomerFields values={form.customer} errors={errors} onChange={updateCustomer} />
          </CheckoutStep>
        )}

        {step === 1 && (
          <CheckoutStep
            key="delivery"
            title={t('delivery.title')}
            description={t('delivery.description', { city: siteConfig.location.city[locale] })}
            onSubmit={next}
            onBack={() => goTo(0)}
            submitLabel={t('continue')}
          >
            <DeliveryFields
              values={form.delivery}
              errors={errors}
              clock={clock}
              onChange={updateDelivery}
              onDateChange={changeDate}
            />
          </CheckoutStep>
        )}

        {step === 2 && (
          <CheckoutStep
            key="review"
            title={t('review.title')}
            description={t('review.description')}
            onSubmit={placeOrder}
            onBack={() => goTo(1)}
            submitLabel={t('placeOrder', { total: formatMoney(total, locale) })}
            submitting={placing}
          >
            <ReviewFields
              form={form}
              errors={errors}
              onEdit={goTo}
              onAcceptTerms={setAcceptTerms}
            />
          </CheckoutStep>
        )}
      </div>

      <aside className={styles.checkoutViewAside} aria-label={t('summaryLabel')}>
        <CartSummary title={t('summaryTitle')} subtotal={subtotal}>
          <OrderLineList lines={lines} className={styles.checkoutViewLines} />
        </CartSummary>
        <Link href="/cart" className={styles.checkoutViewEditCart}>
          {t('editCart')}
        </Link>
      </aside>
    </div>
  );
}
