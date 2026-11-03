import { getLocale, getTranslations } from 'next-intl/server';
import { Icon, type IconName } from '@/components/ui';
import { footerNav } from '@/config/nav';
import { siteConfig } from '@/config/site.config';
import type { Locale } from '@/i18n/locales';
import { Link } from '@/i18n/navigation';
import { formatOpeningHours } from '@/lib/format/hours';
import { whatsappUrl } from '@/lib/whatsapp';
import { Container } from '../Container';
import { LanguageSwitcher } from '../LanguageSwitcher';
import { Logo } from '../Logo';
import styles from './Footer.module.css';

const socialIcons: Record<keyof typeof siteConfig.social, IconName> = {
  instagram: 'instagram',
  facebook: 'facebook',
  tiktok: 'tiktok',
  pinterest: 'globe',
};

/** Site footer: brand, link columns, contact, opening hours. All data from site.config / nav. */
export async function Footer() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('footer');
  const tNav = await getTranslations('nav');
  const { contact, location, social } = siteConfig;
  const city = location.city[locale];
  const hours = formatOpeningHours(siteConfig.hours, locale);
  const socialLinks = Object.entries(social) as [keyof typeof social, string][];

  return (
    <footer className={styles.root}>
      <Container size="xl">
        <div className={styles.grid}>
          <div className={styles.brand}>
            <Logo size="lg" />
            <p className={styles.tagline}>{t('tagline', { city })}</p>
            {socialLinks.length > 0 && (
              <ul className={styles.social} aria-label={t('followUs')}>
                {socialLinks.map(([network, url]) => (
                  <li key={network}>
                    <a
                      href={url}
                      className={styles.socialLink}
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
              <h2 id={`footer-${column.titleKey}`} className={styles.heading}>
                {tNav(column.titleKey)}
              </h2>
              <ul className={styles.links}>
                {column.items.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className={styles.link}>
                      {tNav(item.labelKey)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div>
            <h2 className={styles.heading}>{t('contact')}</h2>
            <address className={styles.contact}>
              <p className={styles.contactRow}>
                <Icon name="mapPin" size="sm" />
                <span>
                  {location.streetAddress}
                  <br />
                  {location.postalCode} {city}, {location.country[locale]}
                </span>
              </p>
              <a href={`tel:${contact.phone.replace(/\s/g, '')}`} className={styles.contactRow}>
                <Icon name="phone" size="sm" />
                <span dir="ltr">{contact.phone}</span>
              </a>
              <a
                href={whatsappUrl()}
                className={styles.contactRow}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="whatsapp" size="sm" />
                <span>{t('whatsapp')}</span>
              </a>
              <a href={`mailto:${contact.email}`} className={styles.contactRow}>
                <Icon name="mail" size="sm" />
                <span>{contact.email}</span>
              </a>
            </address>
          </div>

          <div>
            <h2 className={styles.heading}>{t('hours')}</h2>
            <dl className={styles.hours}>
              {hours.map((row) => (
                <div key={row.days} className={styles.hoursRow}>
                  <dt>{row.days}</dt>
                  <dd>{row.time}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className={styles.bottom}>
          <p>{t('copyright', { year: new Date().getFullYear(), name: siteConfig.name })}</p>
          <p className={styles.payment}>
            <Icon name="truck" size="sm" />
            {t('cashOnDelivery')}
          </p>
          <LanguageSwitcher variant="full" />
        </div>
      </Container>
    </footer>
  );
}
