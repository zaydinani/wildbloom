'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Drawer, Icon, IconButton } from '@/components/ui';
import type { NavItem } from '@/config/nav';
import styles from '../Header/Header.module.scss';
import { HeaderNavLink } from '../HeaderNavLink';
import { LanguageSwitcher } from '../LanguageSwitcher';

export type HeaderMobileMenuProps = {
  items: { href: NavItem['href']; label: string }[];
};

/** Menu button and the drawer it opens. */
export function HeaderMobileMenu({ items }: HeaderMobileMenuProps) {
  const t = useTranslations('header');
  const [open, setOpen] = useState(false);

  return (
    <>
      <IconButton
        icon="menu"
        label={t('openMenu')}
        className={styles.headerMenuButton}
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen(true)}
      />
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={t('menu')}
        side="start"
        size="sm"
        closeLabel={t('closeMenu')}
        footer={<LanguageSwitcher variant="full" />}
      >
        <nav id="mobile-menu" aria-label={t('mainNav')}>
          <ul className={styles.headerMobileList}>
            {items.map((item) => (
              <li key={item.href}>
                <HeaderNavLink
                  href={item.href}
                  className={styles.headerMobileLink}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                  <Icon name="chevronEnd" size="sm" />
                </HeaderNavLink>
              </li>
            ))}
          </ul>
        </nav>
      </Drawer>
    </>
  );
}
