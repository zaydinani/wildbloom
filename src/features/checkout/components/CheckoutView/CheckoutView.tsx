'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { OrderLineList } from '@/components/commerce';
import { Alert, buttonStyles, Icon, Stepper } from '@/components/ui';
import { siteConfig } from '@/config/site.config';
import { useCart } from '@/features/cart/components/CartProvider';
import { CartSummary } from '@/features/cart/components/CartSummary';
import {
  getDeliveryDays,
  getSlotsFor,
  shopClock,
  type ShopClock,
} from '@/features/delivery/schedule';
import { Link, useRouter } from '@/i18n/navigation';
import { cartSubtotal, deliveryFee, findZone } from '@/lib/cart';
import { formatMoney } from '@/lib/format/money';
import { orderRepository, type OrderDraft } from '@/lib/orders';
import { focusFirstError, type CheckoutForm } from '../../form';
import { getPaymentProvider } from '../../payments';
import { revalidateCart } from '../../revalidateCart';
import {
  customerSchema,
  deliverySchema,
  reviewSchema,
  toFieldErrors,
  type FieldErrors,
} from '../../schema';
import { CheckoutStep } from '../CheckoutStep';
import { CustomerFields } from '../CustomerFields';
import { DeliveryFields } from '../DeliveryFields';
import { ReviewFields } from '../ReviewFields';
import styles from './CheckoutView.module.scss';

const STEPS = ['customer', 'delivery', 'review'] as const;

/** First bookable slot of a date, or '' when none. */
function firstSlot(date: string, clock: ShopClock): string {
  return getSlotsFor(date, clock).find((slot) => slot.available)?.id ?? '';
}

function initialForm(zoneId: string | undefined, clock: ShopClock): CheckoutForm {
  const date = getDeliveryDays(clock).find((day) => day.available)?.date ?? '';
  return {
    customer: { fullName: '', phone: '', email: '' },
    delivery: {
      zoneId: zoneId ?? '',
      date,
      slotId: date ? firstSlot(date, clock) : '',
      sendToSelf: false,
      recipientName: '',
      recipientPhone: '',
      address: '',
      instructions: '',
      giftMessage: '',
      anonymous: false,
    },
    acceptTerms: false,
  };
}

type Notice = { kind: 'prices' } | { kind: 'removed'; names: string };

/**
 * Three-step cash-on-delivery checkout: customer → delivery → review.
 * Each step is validated with Zod before moving on; prices are re-checked
 * against the catalogue on arrival and again right before the order is placed.
 */
export function CheckoutView() {
  const locale = useLocale();
  const t = useTranslations('checkout');
  const router = useRouter();
  const { lines, zoneId: cartZoneId, setZone, replaceLines, clear } = useCart();

  const [clock, setClock] = useState(() => shopClock());
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<CheckoutForm>(() => initialForm(cartZoneId, clock));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState(false);

  // Keep "today" and its slots accurate while the page stays open.
  useEffect(() => {
    const timer = setInterval(() => setClock(shopClock()), 60_000);
    return () => clearInterval(timer);
  }, []);

  /** Applies a price re-check to the cart; returns true when something changed. */
  const applyRevalidation = (result: Awaited<ReturnType<typeof revalidateCart>>) => {
    if (!result.pricesChanged && result.removed.length === 0) return false;
    replaceLines(result.lines);
    setNotice(
      result.removed.length > 0
        ? { kind: 'removed', names: result.removed.map((line) => line.name[locale]).join(', ') }
        : { kind: 'prices' },
    );
    return true;
  };

  // Re-check prices once on arrival.
  useEffect(() => {
    if (lines.length === 0) return;
    revalidateCart(lines)
      .then(applyRevalidation)
      .catch(() => {
        // Offline: prices are checked again when placing the order.
      });
    // Only on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const subtotal = cartSubtotal(lines);
  const zoneId = form.delivery.zoneId || undefined;

  const updateCustomer = (field: keyof CheckoutForm['customer'], value: string) => {
    setForm((current) => ({ ...current, customer: { ...current.customer, [field]: value } }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const updateDelivery = <K extends keyof CheckoutForm['delivery']>(
    field: K,
    value: CheckoutForm['delivery'][K],
  ) => {
    setForm((current) => ({ ...current, delivery: { ...current.delivery, [field]: value } }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    if (field === 'zoneId') setZone((value as string) || undefined);
  };

  const changeDate = (date: string) => {
    setForm((current) => {
      const slots = getSlotsFor(date, clock);
      const keepSlot = slots.some((slot) => slot.id === current.delivery.slotId && slot.available);
      return {
        ...current,
        delivery: {
          ...current.delivery,
          date,
          slotId: keepSlot ? current.delivery.slotId : firstSlot(date, clock),
        },
      };
    });
    setErrors((current) => ({ ...current, date: undefined, slotId: undefined }));
  };

  /** Recipient values actually used (copied from the customer when sending to self). */
  const deliveryInput = (values: CheckoutForm) => ({
    ...values.delivery,
    recipientName: values.delivery.sendToSelf
      ? values.customer.fullName
      : values.delivery.recipientName,
    recipientPhone: values.delivery.sendToSelf
      ? values.customer.phone
      : values.delivery.recipientPhone,
  });

  const validate = (index: number): FieldErrors => {
    const result =
      index === 0
        ? customerSchema.safeParse(form.customer)
        : index === 1
          ? deliverySchema(clock).safeParse(deliveryInput(form))
          : reviewSchema.safeParse({ acceptTerms: form.acceptTerms });
    if (result.success) return {};
    const fieldErrors = toFieldErrors(result.error);
    // Recipient fields are hidden when sending to self: report on the checkbox instead.
    if (
      index === 1 &&
      form.delivery.sendToSelf &&
      (fieldErrors.recipientPhone || fieldErrors.recipientName)
    ) {
      fieldErrors.sendToSelf =
        fieldErrors.recipientPhone === 'localPhone' ? 'selfPhoneNotLocal' : 'required';
      delete fieldErrors.recipientName;
      delete fieldErrors.recipientPhone;
    }
    return fieldErrors;
  };

  const goTo = (index: number) => {
    setStep(index);
    setErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const next = () => {
    const stepErrors = validate(step);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      requestAnimationFrame(() => focusFirstError(Object.keys(stepErrors)));
      return;
    }
    goTo(step + 1);
  };

  const placeOrder = async () => {
    // Every step must still be valid (the slot may have expired meanwhile).
    for (const index of [0, 1, 2]) {
      const stepErrors = validate(index);
      if (Object.keys(stepErrors).length > 0) {
        if (index !== step) setStep(index);
        setErrors(stepErrors);
        requestAnimationFrame(() => focusFirstError(Object.keys(stepErrors)));
        return;
      }
    }

    setPlacing(true);
    setPlaceError(false);
    try {
      const check = await revalidateCart(lines);
      if (applyRevalidation(check)) {
        setPlacing(false);
        return;
      }

      const customer = customerSchema.parse(form.customer);
      const delivery = deliverySchema(clock).parse(deliveryInput(form));
      const zone = findZone(delivery.zoneId)!;
      const slot = siteConfig.delivery.timeSlots.find(
        (candidate) => candidate.id === delivery.slotId,
      )!;
      const orderSubtotal = cartSubtotal(check.lines);
      const fee = deliveryFee(zone.id, orderSubtotal) ?? zone.fee;

      const draft: OrderDraft = {
        locale,
        customer: {
          fullName: customer.fullName,
          phone: customer.phone,
          email: customer.email || undefined,
        },
        delivery: {
          zoneId: zone.id,
          zoneName: zone.name,
          date: delivery.date,
          slot: { id: slot.id, start: slot.start, end: slot.end },
          recipient: { name: delivery.recipientName, phone: delivery.recipientPhone },
          address: delivery.address,
          instructions: delivery.instructions || undefined,
          giftMessage: delivery.giftMessage || undefined,
          anonymous: delivery.anonymous,
        },
        lines: check.lines,
        subtotal: orderSubtotal,
        deliveryFee: fee,
        total: orderSubtotal + fee,
        paymentMethod: 'cod',
      };

      const payment = await getPaymentProvider(draft.paymentMethod).process(draft);
      if (payment.redirectUrl) {
        window.location.assign(payment.redirectUrl);
        return;
      }
      await orderRepository.create(draft, payment.status);
      clear();
      router.push('/checkout/confirmation');
    } catch {
      setPlaceError(true);
      setPlacing(false);
    }
  };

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

  const fee = deliveryFee(zoneId, subtotal);

  return (
    <div className={styles.checkoutView}>
      <div className={styles.checkoutViewMain}>
        <Stepper
          label={t('stepsLabel')}
          steps={STEPS.map((key) => t(`steps.${key}`))}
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
            {t('placeErrorText')}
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
            submitLabel={t('placeOrder', { total: formatMoney(subtotal + (fee ?? 0), locale) })}
            submitting={placing}
          >
            <ReviewFields
              form={form}
              errors={errors}
              onEdit={goTo}
              onAcceptTerms={(accepted) => {
                setForm((current) => ({ ...current, acceptTerms: accepted }));
                setErrors((current) => ({ ...current, acceptTerms: undefined }));
              }}
            />
          </CheckoutStep>
        )}
      </div>

      <aside className={styles.checkoutViewAside} aria-label={t('summaryLabel')}>
        <CartSummary title={t('summaryTitle')} subtotal={subtotal} zoneId={zoneId}>
          <OrderLineList lines={lines} className={styles.checkoutViewLines} />
        </CartSummary>
        <Link href="/cart" className={styles.checkoutViewEditCart}>
          {t('editCart')}
        </Link>
      </aside>
    </div>
  );
}
