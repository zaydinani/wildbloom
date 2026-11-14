import type { ReactNode } from 'react';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import { mainNav } from '@/config/nav';
import { siteConfig } from '@/config/site.config';
import { Container } from '../Container';
import { HeaderMobileMenu } from '../HeaderMobileMenu';
import { HeaderNavLink } from '../HeaderNavLink';
import { LanguageSwitcher } from '../LanguageSwitcher';
import { Logo } from '../Logo';
import styles from './Header.module.scss';

export type HeaderProps = {
  /** Icon links after the language switcher (wishlist, cart). See `HeaderIconLink`. */
  actions?: ReactNode;
  className?: string;
};

/** Sticky site header: logo, main navigation, language switcher and action links. */
export function Header({ actions, className }: HeaderProps) {
  const t = useTranslations('header');
  const tNav = useTranslations('nav');
  const items = mainNav.map((item) => ({ href: item.href, label: tNav(item.labelKey) }));

  return (
    <header className={clsx(styles.header, className)}>
      <Container size="xl" className={styles.headerBar}>
        <div className={styles.headerStart}>
          <HeaderMobileMenu items={items} />
          <Logo label={t('home', { name: siteConfig.name })} />
        </div>

        <nav aria-label={t('mainNav')} className={styles.headerNav}>
          <ul className={styles.headerNavList}>
            {items.map((item) => (
              <li key={item.href}>
                <HeaderNavLink href={item.href} className={styles.headerNavLink}>
                  {item.label}
                </HeaderNavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.headerActions}>
          <LanguageSwitcher className={styles.headerDesktopOnly} />
          {actions}
        </div>
      </Container>
    </header>
  );
}
