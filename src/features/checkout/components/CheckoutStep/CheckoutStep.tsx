'use client';

import { useEffect, useRef, type FormEvent, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui';
import styles from './CheckoutStep.module.scss';

export interface CheckoutStepProps {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  /** Submits the step (validate + go next / place order). */
  onSubmit: () => void;
  onBack?: () => void;
  submitLabel: string;
  submitting?: boolean;
}

/** One checkout step as a form. Focus moves to its heading when it appears. */
export function CheckoutStep({
  title,
  description,
  children,
  onSubmit,
  onBack,
  submitLabel,
  submitting = false,
}: CheckoutStepProps) {
  const t = useTranslations('checkout');
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <form className={styles.checkoutStep} onSubmit={handleSubmit} noValidate>
      <header className={styles.checkoutStepHeader}>
        <h2 ref={headingRef} tabIndex={-1} className={styles.checkoutStepTitle}>
          {title}
        </h2>
        {description && <p className={styles.checkoutStepDescription}>{description}</p>}
      </header>
      <div className={styles.checkoutStepBody}>{children}</div>
      <div className={styles.checkoutStepNav}>
        {onBack && (
          <Button variant="ghost" iconStart="arrowStart" onClick={onBack} disabled={submitting}>
            {t('back')}
          </Button>
        )}
        <Button
          type="submit"
          size="lg"
          iconEnd="arrowEnd"
          loading={submitting}
          className={styles.checkoutStepSubmit}
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
