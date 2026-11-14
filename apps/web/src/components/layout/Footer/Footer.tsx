import { getLocale, getTranslations } from 'next-intl/server';
import { Icon, type IconName } from '@/components/ui';
import { footerNav } from '@/config/nav';
import type { SiteConfig } from '@/config/types';
import { getSiteConfig } from '@/lib/data';
import type { Locale } from '@/i18n/locales';
import { Link } from '@/i18n/navigation';
import { formatOpeningHours } from '@/lib/format/hours';
import { whatsappUrl } from '@/lib/whatsapp';
import { Container } from '../Container';
import { LanguageSwitcher } from '../LanguageSwitcher';
import { Logo } from '../Logo';
import styles from './Footer.module.scss';

const socialIcons: Record<keyof SiteConfig['social'], IconName> = {
  instagram: 'instagram',
  facebook: 'facebook',
  tiktok: 'tiktok',
  pinterest: 'globe',
};

/** Site footer: brand, link columns, contact, opening hours. All data from site.config / nav. */
export async function Footer() {
  const siteConfig = await getSiteConfig();
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('footer');
  const tNav = await getTranslations('nav');
  const { contact, location, social } = siteConfig;
  const city = location.city[locale];
  const hours = formatOpeningHours(siteConfig.hours, locale);
  const socialLinks = Object.entries(social) as [keyof typeof social, string][];

  return (
    <footer className={styles.footer}>
      <Container size="xl">
        <div className={styles.footerGrid}>
          <div className={styles.footerBrand}>
            <Logo size="lg" />
            <p className={styles.footerTagline}>{t('tagline', { city })}</p>
            {socialLinks.length > 0 && (
              <ul className={styles.footerSocial} aria-label={t('followUs')}>
                {socialLinks.map(([network, url]) => (
                  <li key={network}>
                    <a
                      href={url}
                      className={styles.footerSocialLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t(`social.${network}`)}
                    >
                      <Icon name={socialIcons[network]} />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {footerNav.map((column) => (
            <nav key={column.titleKey} aria-labelledby={`footer-${column.titleKey}`}>
              <h2 id={`footer-${column.titleKey}`} className={styles.footerHeading}>
                {tNav(column.titleKey)}
              </h2>
              <ul className={styles.footerLinks}>
                {column.items.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className={styles.footerLink}>
                      {tNav(item.labelKey)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div>
            <h2 className={styles.footerHeading}>{t('contact')}</h2>
            <address className={styles.footerContact}>
              <p className={styles.footerContactRow}>
                <Icon name="mapPin" size="sm" />
                <span>
                  {location.streetAddress}
                  <br />
                  {location.postalCode} {city}, {location.country[locale]}
                </span>
              </p>
              <a
                href={`tel:${contact.phone.replace(/\s/g, '')}`}
                className={styles.footerContactRow}
              >
                <Icon name="phone" size="sm" />
                <span dir="ltr">{contact.phone}</span>
              </a>
              <a
                href={whatsappUrl({ phone: contact.whatsapp })}
                className={styles.footerContactRow}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="whatsapp" size="sm" />
                <span>{t('whatsapp')}</span>
              </a>
              <a href={`mailto:${contact.email}`} className={styles.footerContactRow}>
                <Icon name="mail" size="sm" />
                <span>{contact.email}</span>
              </a>
            </address>
          </div>

          <div>
            <h2 className={styles.footerHeading}>{t('hours')}</h2>
            <dl className={styles.footerHours}>
              {hours.map((row) => (
                <div key={row.days} className={styles.footerHoursRow}>
                  <dt>{row.days}</dt>
                  <dd>{row.time}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className={styles.footerBottom}>
          <p>{t('copyright', { year: new Date().getFullYear(), name: siteConfig.name })}</p>
          <p className={styles.footerPayment}>
            <Icon name="truck" size="sm" />
            {t('cashOnDelivery')}
          </p>
          <LanguageSwitcher variant="full" label={t('languageLabel')} />
        </div>
      </Container>
    </footer>
  );
}
