'use client';

import { useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { Alert, Button, Input } from '@/components/ui';
import { useRouter } from '@/i18n/navigation';
import { createAdminClient } from '@/lib/admin-api';
import { useDataSource } from '@/lib/siteConfig/SiteConfigProvider';
import { loginFailure, validateLogin, type LoginFailure, type LoginFieldErrors } from '../../login';
import styles from './LoginForm.module.scss';

/** Email + password sign-in. On success the API sets the session cookie and the dashboard opens. */
export function LoginForm() {
  const t = useTranslations('admin.login');
  const router = useRouter();
  const { apiUrl, apiSameOrigin } = useDataSource();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<LoginFieldErrors>({});
  const [failure, setFailure] = useState<LoginFailure | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field: keyof typeof values, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fieldErrors = validateLogin(values);
    setErrors(fieldErrors);
    setFailure(null);
    if (Object.keys(fieldErrors).length > 0) return;

    setSubmitting(true);
    try {
      // A wrong password answers 401: here that is a message, not "go to login".
      await createAdminClient({
        apiUrl,
        sameOrigin: apiSameOrigin,
        onUnauthenticated: () => {},
      }).post('/auth/login', values);
      router.replace('/admin');
      router.refresh();
    } catch (error) {
      setFailure(loginFailure(error));
      setSubmitting(false);
    }
  };

  const errorFor = (field: keyof LoginFieldErrors) => {
    const key = errors[field];
    return key ? t(`errors.${key}`) : undefined;
  };

  return (
    <form className={styles.loginForm} onSubmit={onSubmit} noValidate>
      {failure && (
        <Alert variant="danger" title={t('failedTitle')}>
          {t(`errors.${failure}`)}
        </Alert>
      )}
      <Input
        id="login-email"
        type="email"
        label={t('email')}
        autoComplete="username"
        required
        value={values.email}
        error={errorFor('email')}
        onChange={(event) => update('email', event.target.value)}
      />
      <Input
        id="login-password"
        type="password"
        label={t('password')}
        autoComplete="current-password"
        required
        value={values.password}
        error={errorFor('password')}
        onChange={(event) => update('password', event.target.value)}
      />
      <Button type="submit" size="lg" fullWidth loading={submitting}>
        {t('submit')}
      </Button>
    </form>
  );
}
