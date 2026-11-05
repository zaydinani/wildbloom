'use client';

import { useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { z } from 'zod';
import { Alert, Button, Input, Select, Textarea } from '@/components/ui';
import { siteConfig } from '@/config/site.config';
import { whatsappUrl } from '@/lib/whatsapp';
import styles from './ContactForm.module.scss';

const topics = ['order', 'event', 'other'] as const;
type Topic = (typeof topics)[number];

const schema = z.object({
  topic: z.enum(topics),
  name: z.string().trim().min(2, 'name'),
  phone: z.string().trim().optional(),
  message: z.string().trim().min(10, 'message').max(1000, 'tooLong'),
});

type Values = { topic: Topic; name: string; phone: string; message: string };
type ErrorKey = 'name' | 'message' | 'tooLong';

/**
 * Contact form without a backend: it validates, then opens WhatsApp with the
 * message pre-filled. To send emails instead, post `values` to an API route.
 */
export function ContactForm() {
  const t = useTranslations('contact.form');
  const [values, setValues] = useState<Values>({
    topic: 'order',
    name: '',
    phone: '',
    message: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof Values, ErrorKey>>>({});
  const [sent, setSent] = useState(false);

  const update = <K extends keyof Values>(field: K, value: Values[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const result = schema.safeParse(values);
    if (!result.success) {
      const next: typeof errors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof Values;
        next[field] ??= issue.message as ErrorKey;
      }
      setErrors(next);
      document.getElementById(`contact-${Object.keys(next)[0]}`)?.focus();
      return;
    }
    const { topic, name, phone, message } = result.data;
    const text = t('whatsappMessage', {
      shop: siteConfig.name,
      topic: t(`topics.${topic}`),
      name,
      phone: phone || '—',
      message,
    });
    window.open(whatsappUrl(text), '_blank', 'noopener,noreferrer');
    setSent(true);
  };

  const errorFor = (field: keyof Values) => {
    const key = errors[field];
    return key ? t(`errors.${key}`) : undefined;
  };

  return (
    <form className={styles.contactForm} onSubmit={onSubmit} noValidate>
      {sent && (
        <Alert variant="success" title={t('sentTitle')}>
          {t('sentText')}
        </Alert>
      )}
      <Select
        id="contact-topic"
        label={t('topic')}
        value={values.topic}
        onChange={(event) => update('topic', event.target.value as Topic)}
        options={topics.map((topic) => ({ value: topic, label: t(`topics.${topic}`) }))}
      />
      <div className={styles.contactFormGrid}>
        <Input
          id="contact-name"
          label={t('name')}
          autoComplete="name"
          required
          value={values.name}
          error={errorFor('name')}
          onChange={(event) => update('name', event.target.value)}
        />
        <Input
          id="contact-phone"
          type="tel"
          label={t('phone')}
          autoComplete="tel"
          value={values.phone}
          onChange={(event) => update('phone', event.target.value)}
        />
      </div>
      <Textarea
        id="contact-message"
        label={t('message')}
        placeholder={t('messagePlaceholder')}
        rows={5}
        maxLength={1000}
        required
        value={values.message}
        error={errorFor('message')}
        onChange={(event) => update('message', event.target.value)}
      />
      <div className={styles.contactFormActions}>
        <Button type="submit" size="lg" iconStart="whatsapp">
          {t('submit')}
        </Button>
        <p className={styles.contactFormAlt}>
          {t('orEmail')}{' '}
          <a href={`mailto:${siteConfig.contact.email}`}>{siteConfig.contact.email}</a>
        </p>
      </div>
    </form>
  );
}
