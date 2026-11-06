'use client';

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { siteConfig } from '@/config/site.config';
import { useCart } from '@/features/cart/components/CartProvider';
import { useRouter } from '@/i18n/navigation';
import { cartSubtotal } from '@/lib/cart';
import { shopClock } from '@/lib/delivery/schedule';
import { orderRepository } from '@/lib/orders';
import { buildOrderDraft, initialForm, slotForDate, validateStep } from './checkoutLogic';
import { focusFirstError, type CheckoutForm } from './form';
import { getPaymentProvider } from './payments';
import { revalidateCart } from './revalidateCart';
import type { FieldErrors } from './schema';

export type CheckoutNotice = { kind: 'prices' } | { kind: 'removed'; names: string };

const showErrors = (errors: FieldErrors) =>
  requestAnimationFrame(() => focusFirstError(Object.keys(errors)));

/**
 * State and actions of the checkout. Each step is validated before moving on;
 * prices are re-checked against the catalogue on arrival and again right before
 * the order is placed.
 */
export function useCheckout() {
  const locale = useLocale();
  const router = useRouter();
  const { lines, zoneId: cartZoneId, setZone, replaceLines, clear } = useCart();

  const [clock, setClock] = useState(() => shopClock(siteConfig.timeZone));
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<CheckoutForm>(() => initialForm(cartZoneId, clock));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<CheckoutNotice | null>(null);
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState(false);

  // Keep "today" and its slots accurate while the page stays open.
  useEffect(() => {
    const timer = setInterval(() => setClock(shopClock(siteConfig.timeZone)), 60_000);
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
    setForm((current) => ({
      ...current,
      delivery: {
        ...current.delivery,
        date,
        slotId: slotForDate(date, current.delivery.slotId, clock),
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
    const stepErrors = validateStep(form, step, clock);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      showErrors(stepErrors);
      return;
    }
    goTo(step + 1);
  };

  const placeOrder = async () => {
    // Every step must still be valid (the slot may have expired meanwhile).
    for (const index of [0, 1, 2]) {
      const stepErrors = validateStep(form, index, clock);
      if (Object.keys(stepErrors).length > 0) {
        if (index !== step) setStep(index);
        setErrors(stepErrors);
        showErrors(stepErrors);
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

      const draft = buildOrderDraft(form, check.lines, clock, locale);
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
    zoneId: form.delivery.zoneId || undefined,
    updateCustomer,
    updateDelivery,
    changeDate,
    setAcceptTerms,
    goTo,
    next,
    placeOrder,
  };
}
