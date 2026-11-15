'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Alert, Breadcrumbs, Pagination, Stepper } from '@/components/ui';
import styles from './Styleguide.module.scss';
import { Row, Section } from './StyleguideSection';

/** Breadcrumbs, Pagination, Stepper and Alert examples. */
export function NavigationShowcase() {
  const t = useTranslations('styleguide');
  const tNav = useTranslations('nav');
  const tCrumbs = useTranslations('breadcrumbs');
  const tSteps = useTranslations('checkout.steps');
  const tShop = useTranslations('shop.pagination');
  const tNotice = useTranslations('checkout.notice');
  const [step, setStep] = useState(1);

  return (
    <Section id="navigation" title={t('sections.navigation')}>
      <Row label="Breadcrumbs">
        <Breadcrumbs
          label={tCrumbs('label')}
          items={[
            { label: tCrumbs('home'), href: '#navigation' },
            { label: tNav('shop'), href: '#navigation' },
            { label: t('sample.headingCard') },
          ]}
        />
      </Row>
      <Row label="Pagination">
        <Pagination
          currentPage={4}
          totalPages={9}
          getHref={(page) => `#page-${page}`}
          labels={{
            nav: tShop('nav'),
            previous: tShop('previous'),
            next: tShop('next'),
            page: (page) => tShop('page', { page }),
          }}
        />
      </Row>
      <Row label="Stepper">
        <Stepper
          label={t('sections.navigation')}
          steps={[tSteps('customer'), tSteps('delivery'), tSteps('review')]}
          current={step}
          onStepClick={setStep}
        />
      </Row>
      <Row label="Alert">
        <div className={styles.styleguideAlertStack}>
          <Alert variant="info" title={t('sample.toastInfoTitle')} />
          <Alert variant="success" title={t('sample.toastSuccessTitle')}>
            {t('sample.toastSuccessBody')}
          </Alert>
          <Alert variant="warning" title={tNotice('pricesTitle')}>
            {tNotice('pricesText')}
          </Alert>
          <Alert variant="danger" title={t('sample.toastErrorTitle')}>
            {t('sample.toastErrorBody')}
          </Alert>
        </div>
      </Row>
    </Section>
  );
}
