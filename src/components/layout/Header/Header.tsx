'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Drawer, Icon, IconButton, iconButtonStyles } from '@/components/ui';
import { mainNav } from '@/config/nav';
import { siteConfig } from '@/config/site.config';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/utils/cn';
import { Container } from '../Container';
import { LanguageSwitcher } from '../LanguageSwitcher';
import { Logo } from '../Logo';
import styles from './Header.module.scss';

export interface HeaderProps {
  /** Items in the cart, shown as a badge. */
  cartCount?: number;
  /** Items in the wishlist, shown as a badge. */
  wishlistCount?: number;
  /** When set, the cart icon opens this (e.g. a cart drawer) instead of going to the cart page. */
  onCartClick?: () => void;
  className?: string;
}

/** Sticky site header: logo, main navigation, language switcher, wishlist and cart. */
export function Header({ cartCount = 0, wishlistCount = 0, onCartClick, className }: HeaderProps) {
  const t = useTranslations('header');
  const tNav = useTranslations('nav');
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className={cn(styles.header, className)}>
      <Container size="xl" className={styles.headerBar}>
        <div className={styles.headerStart}>
          <IconButton
            icon="menu"
            label={t('openMenu')}
            className={styles.headerMenuButton}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen(true)}
          />
          <Logo label={t('home', { name: siteConfig.name })} />
        </div>

        <nav aria-label={t('mainNav')} className={styles.headerNav}>
          <ul className={styles.headerNavList}>
            {mainNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    styles.headerNavLink,
                    isActive(item.href) && styles.headerNavLinkIsActive,
                  )}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                >
                  {tNav(item.labelKey)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.headerActions}>
          <LanguageSwitcher className={styles.headerDesktopOnly} />
          <Link
            href="/wishlist"
            className={iconButtonStyles()}
            aria-label={t('wishlist', { count: wishlistCount })}
          >
            <Icon name="heart" />
            {wishlistCount > 0 && <span className={styles.headerCount}>{wishlistCount}</span>}
          </Link>
          <Link
            href="/cart"
            className={iconButtonStyles()}
            aria-label={t('cart', { count: cartCount })}
            aria-haspopup={onCartClick ? 'dialog' : undefined}
            onClick={(event) => {
              // Keep the link for no-JS / new-tab use; open the drawer on a plain click.
              if (!onCartClick || event.metaKey || event.ctrlKey || event.shiftKey) return;
              event.preventDefault();
              onCartClick();
            }}
          >
            <Icon name="bag" />
            {cartCount > 0 && <span className={styles.headerCount}>{cartCount}</span>}
          </Link>
        </div>
      </Container>

      <Drawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={t('menu')}
        side="start"
        size="sm"
        closeLabel={t('closeMenu')}
        footer={<LanguageSwitcher variant="full" />}
      >
        <nav id="mobile-menu" aria-label={t('mainNav')}>
          <ul className={styles.headerMobileList}>
            {mainNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    styles.headerMobileLink,
                    isActive(item.href) && styles.headerNavLinkIsActive,
                  )}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  {tNav(item.labelKey)}
                  <Icon name="chevronEnd" size="sm" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Drawer>
    </header>
  );
}
