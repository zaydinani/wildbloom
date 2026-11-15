import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { LanguageSwitcher, Logo } from '@/components/layout';
import { Card } from '@/components/ui';
import { LoginForm } from '@/features/admin/components/LoginForm';
import type { Locale } from '@/i18n/locales';
import { redirect } from '@/i18n/navigation';
import { getAdminUser } from '@/lib/admin-api/server';
import styles from './page.module.scss';

type LoginPageProps = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: LoginPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin.login' });
  return { title: t('title') };
}

export default async function LoginPage({ params }: LoginPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  // Already signed in: straight to the dashboard. If the API is down, show the form
  // anyway; signing in will say the server isn't answering.
  const user = await getAdminUser().catch(() => null);
  if (user) redirect({ href: '/admin', locale });

  const t = await getTranslations({ locale, namespace: 'admin.login' });

  return (
    <main id="main" className={styles.loginPage}>
      <div className={styles.loginPageInner}>
        <div className={styles.loginPageTop}>
          <Logo />
          <LanguageSwitcher />
        </div>
        <Card variant="elevated" padding="lg">
          <h1 className={styles.loginPageTitle}>{t('title')}</h1>
          <p className={styles.loginPageIntro}>{t('intro')}</p>
          <LoginForm />
        </Card>
      </div>
    </main>
  );
}
