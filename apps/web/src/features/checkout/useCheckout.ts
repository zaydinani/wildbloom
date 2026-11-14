'use client';

import { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { useCart } from '@/features/cart/components/CartProvider';
import { useRouter } from '@/i18n/navigation';
import { cartSubtotal } from '@/lib/cart';
import { shopClock } from '@/lib/delivery/schedule';
import { OrderFailedError, orderRepository, submitOrder, type OrderFailure } from '@/lib/orders';
import { useDataSource, useSiteConfig } from '@/lib/siteConfig/SiteConfigProvider';
import { buildOrderDraft, initialForm, slotForDate, validateStep } from './checkoutLogic';
import { focusFirstError, type CheckoutForm } from './form';
import { getPaymentProvider } from './payments';
import { revalidateCart } from './revalidateCart';
import type { FieldErrors } from './schema';

export type CheckoutNotice = { kind: 'prices' } | { kind: 'removed'; names: string };

/** Why the last attempt failed: an API refusal code, or 'UNAVAILABLE' (network, server). */
export type PlaceError = OrderFailure;

// Refusals fixed by refreshing the cart, and those fixed by picking another date or slot.
const cartRefusals: OrderFailure[] = [
  'PRODUCT_UNAVAILABLE',
  'VARIANT_UNAVAILABLE',
  'ADD_ON_UNAVAILABLE',
  'PRICE_CHANGED',
];
const scheduleRefusals: OrderFailure[] = ['CUTOFF_PASSED', 'DATE_UNAVAILABLE', 'SLOT_UNAVAILABLE'];

const showErrors = (errors: FieldErrors) =>
  requestAnimationFrame(() => focusFirstError(Object.keys(errors)));

/**
 * State and actions of the checkout. Each step is validated before moving on;
 * prices are re-checked against the catalogue on arrival and again right before
 * the order is placed. In API mode the API has the last word: it prices the order
 * itself and may refuse it with a code the checkout explains.
 */
export function useCheckout() {
  const siteConfig = useSiteConfig();
  const priceSource = useDataSource();
  const locale = useLocale();
  const router = useRouter();
  const { lines, replaceLines, clear } = useCart();

  const [clock, setClock] = useState(() => shopClock(siteConfig.timeZone));
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<CheckoutForm>(() => initialForm(clock, siteConfig));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<CheckoutNotice | null>(null);
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState<PlaceError | null>(null);
  // One key per checkout attempt, kept until the API answers, so a retry after a
  // timeout or a double click can't create a second order.
  const idempotencyKey = useRef<string | null>(null);

  // Keep "today" and its slots accurate while the page stays open.
  useEffect(() => {
    const timer = setInterval(() => setClock(shopClock(siteConfig.timeZone)), 60_000);
    return () => clearInterval(timer);
  }, [siteConfig.timeZone]);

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
    revalidateCart(lines, priceSource)
      .then(applyRevalidation)
      .catch(() => {
        // Offline: prices are checked again when placing the order.
      });
    // Only on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
  };

  const changeDate = (date: string) => {
    setForm((current) => ({
      ...current,
      delivery: {
        ...current.delivery,
        date,
        slotId: slotForDate(date, current.delivery.slotId, clock, siteConfig),
      },
    }));
    setErrors((current) => ({ ...current, date: undefined, slotId: undefined }));
  };

  const setAcceptTerms = (accepted: boolean) => {
    setForm((current) => ({ ...current, acceptTerms: accepted }));
    setErrors((current) => ({ ...current, acceptTerms: undefined }));
  };

  const goTo = (index: number) => {
    setStep(index);
    setErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const next = () => {
    const stepErrors = validateStep(form, step, clock, siteConfig);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      showErrors(stepErrors);
      return;
    }
    goTo(step + 1);
  };

  /** Explains a failed attempt and, where possible, fixes what the API refused. */
  const handleFailure = async (error: unknown) => {
    const failure = error instanceof OrderFailedError ? error : null;
    // A refusal is final for this request: the next attempt is a new one, with a new key.
    if (failure?.refused) idempotencyKey.current = null;
    setPlaceError(failure?.code ?? 'UNAVAILABLE');
    if (!failure) return;

    if (cartRefusals.includes(failure.code)) {
      try {
        applyRevalidation(await revalidateCart(lines, priceSource));
      } catch {
        // The message already asks to check the cart.
      }
    } else if (scheduleRefusals.includes(failure.code)) {
      // Back to the delivery step with today's clock, so expired options are hidden.
      setClock(shopClock(siteConfig.timeZone));
      setStep(1);
      setErrors({ slotId: 'slotUnavailable' });
    }
  };

  const placeOrder = async () => {
    // Every step must still be valid (the slot may have expired meanwhile).
    for (const index of [0, 1, 2]) {
      const stepErrors = validateStep(form, index, clock, siteConfig);
      if (Object.keys(stepErrors).length > 0) {
        if (index !== step) setStep(index);
        setErrors(stepErrors);
        showErrors(stepErrors);
        return;
      }
    }

    setPlacing(true);
    setPlaceError(null);
    try {
      const check = await revalidateCart(lines, priceSource);
      if (applyRevalidation(check)) {
        setPlacing(false);
        return;
      }

      const draft = buildOrderDraft(form, check.lines, clock, locale, siteConfig);
      const payment = await getPaymentProvider(draft.paymentMethod).process(draft);
      if (payment.redirectUrl) {
        window.location.assign(payment.redirectUrl);
        return;
      }
      if (priceSource.dataSource === 'api') {
        idempotencyKey.current ??= crypto.randomUUID();
        const order = await submitOrder(priceSource.apiUrl, draft, idempotencyKey.current);
        idempotencyKey.current = null;
        orderRepository.remember(order);
      } else {
        await orderRepository.create(draft, payment.status);
      }
      clear();
      router.push('/checkout/confirmation');
    } catch (error) {
      await handleFailure(error);
      setPlacing(false);
    }
  };

  return {
    clock,
    step,
    form,
    errors,
    notice,
    placing,
    placeError,
    lines,
    subtotal: cartSubtotal(lines, siteConfig.currency.code),
    updateCustomer,
    updateDelivery,
    changeDate,
    setAcceptTerms,
    goTo,
    next,
    placeOrder,
  };
}
