import { useLocale, useTranslations } from 'next-intl';
import { Container } from '@/components/layout';
import { MapEmbed } from '@/components/sections';
import { mapEmbedUrl } from '@/lib/maps';
import { ContactDetails } from '../ContactDetails';
import { ContactForm } from '../ContactForm';
import styles from './ContactView.module.css';

/** Contact page body: message form, shop details and map. */
export function ContactView() {
  const locale = useLocale();
  const t = useTranslations('contact');

  return (
    <Container size="xl" className={styles.root}>
      <div className={styles.grid}>
        <section aria-labelledby="contact-form-title" className={styles.form}>
          <h2 id="contact-form-title" className={styles.title}>
            {t('form.title')}
          </h2>
          <p className={styles.intro}>{t('form.intro')}</p>
          <ContactForm />
        </section>
        <ContactDetails />
      </div>
      <section aria-labelledby="contact-map-title" className={styles.map}>
        <h2 id="contact-map-title" className={styles.title}>
          {t('mapTitle')}
        </h2>
        <MapEmbed src={mapEmbedUrl(locale)} title={t('mapLabel')} />
      </section>
    </Container>
  );
}
