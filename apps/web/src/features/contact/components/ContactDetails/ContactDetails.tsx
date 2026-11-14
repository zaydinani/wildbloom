import type { ReactNode } from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Icon, type IconName } from '@/components/ui';
import type { Locale } from '@/i18n/locales';
import { getSiteConfig } from '@/lib/data';
import { formatOpeningHours } from '@/lib/format/hours';
import { directionsUrl } from '@/lib/maps';
import clsx from 'clsx';
import { whatsappUrl } from '@/lib/whatsapp';
import styles from './ContactDetails.module.scss';

function Row({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <div className={styles.contactDetailsRow}>
      <span className={styles.contactDetailsIcon}>
        <Icon name={icon} />
      </span>
      <div>
        <p className={styles.contactDetailsRowTitle}>{title}</p>
        <div className={styles.contactDetailsRowBody}>{children}</div>
      </div>
    </div>
  );
}

export type ContactDetailsProps = {
  className?: string;
};

/** Shop address, phone, WhatsApp, email and opening hours — all from site.config. */
export async function ContactDetails({ className }: ContactDetailsProps) {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('contact.details');
  const siteConfig = await getSiteConfig();
  const { contact, location } = siteConfig;
  const hours = formatOpeningHours(siteConfig.hours, locale);

  return (
    <address className={clsx(styles.contactDetails, className)}>
      <Row icon="mapPin" title={t('address')}>
        <p>
          {location.streetAddress}
          <br />
          {location.postalCode} {location.city[locale]}, {location.country[locale]}
        </p>
        <a href={directionsUrl()} target="_blank" rel="noopener noreferrer">
          {t('directions')}
        </a>
      </Row>
      <Row icon="phone" title={t('phone')}>
        <a href={`tel:${contact.phone.replace(/\s/g, '')}`} dir="ltr">
          {contact.phone}
        </a>
      </Row>
      <Row icon="whatsapp" title="WhatsApp">
        <a
          href={whatsappUrl({ phone: contact.whatsapp })}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t('whatsapp')}
        </a>
      </Row>
      <Row icon="mail" title={t('email')}>
        <a href={`mailto:${contact.email}`}>{contact.email}</a>
      </Row>
      <Row icon="clock" title={t('hours')}>
        <dl className={styles.contactDetailsHours}>
          {hours.map((row) => (
            <div key={row.days}>
              <dt>{row.days}</dt>
              <dd>{row.time}</dd>
            </div>
          ))}
        </dl>
      </Row>
    </address>
  );
}
