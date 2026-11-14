import { useLocale, useTranslations } from 'next-intl';
import { Container } from '@/components/layout';
import { MapEmbed } from '@/components/sections';
import { mapEmbedUrl } from '@/lib/maps';
import { ContactDetails } from '../ContactDetails';
import { ContactForm } from '../ContactForm';
import styles from './ContactView.module.scss';

/** Contact page body: message form, shop details and map. */
export function ContactView() {
  const locale = useLocale();
  const t = useTranslations('contact');

  return (
    <Container size="xl" className={styles.contactView}>
      <div className={styles.contactViewGrid}>
        <section aria-labelledby="contact-form-title" className={styles.contactViewForm}>
          <h2 id="contact-form-title" className={styles.contactViewTitle}>
            {t('form.title')}
          </h2>
          <p className={styles.contactViewIntro}>{t('form.intro')}</p>
          <ContactForm />
        </section>
        <ContactDetails />
      </div>
      <section aria-labelledby="contact-map-title" className={styles.contactViewMap}>
        <h2 id="contact-map-title" className={styles.contactViewTitle}>
          {t('mapTitle')}
        </h2>
        <MapEmbed src={mapEmbedUrl(locale)} title={t('mapLabel')} />
      </section>
    </Container>
  );
}
