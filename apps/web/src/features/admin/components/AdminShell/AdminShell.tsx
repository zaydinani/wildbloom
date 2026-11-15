'use client';

import { useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { hasRole, type AuthUser } from '@wildbloom/shared';
import { AdminLayout, Sidebar, Topbar, type SidebarItem } from '@/components/admin';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { Drawer, Icon, IconButton, SkipLink } from '@/components/ui';
import { adminNav } from '@/config/adminNav';
import { Link } from '@/i18n/navigation';
import { LogoutButton } from '../LogoutButton';
import styles from './AdminShell.module.scss';

export type AdminShellProps = {
  user: AuthUser;
  /** The brand (logo), rendered on the server. */
  brand: ReactNode;
  children: ReactNode;
};

/**
 * The dashboard around every signed-in page: sidebar (a drawer on phones), top
 * bar with the user, language switcher and sign-out. Sections the user's role
 * can't open are left out of the menu (their pages refuse access too).
 */
export function AdminShell({ user, brand, children }: AdminShellProps) {
  const t = useTranslations('admin');
  const [menuOpen, setMenuOpen] = useState(false);

  const items: SidebarItem[] = adminNav
    .filter((item) => hasRole(user, item.role))
    .map((item) => ({ href: item.href, icon: item.icon, label: t(`nav.${item.key}`) }));

  const sidebar = (onNavigate?: () => void) => (
    <Sidebar
      label={t('nav.label')}
      items={items}
      brand={brand}
      onNavigate={onNavigate}
      footer={
        <Link href="/" className={styles.adminShellShopLink} onClick={onNavigate}>
          <Icon name="arrowStart" size="sm" />
          {t('nav.viewShop')}
        </Link>
      }
    />
  );

  return (
    <>
      <SkipLink>{t('skipToContent')}</SkipLink>
      <AdminLayout
        sidebar={sidebar()}
        topbar={
          <Topbar
            start={
              <IconButton
                icon="menu"
                label={t('topbar.openMenu')}
                variant="ghost"
                className={styles.adminShellMenuButton}
                onClick={() => setMenuOpen(true)}
              />
            }
            userName={user.name}
            roleLabel={t(`roles.${user.role}`)}
            actions={
              <>
                <LanguageSwitcher />
                <LogoutButton />
              </>
            }
          />
        }
      >
        {children}
      </AdminLayout>
      <Drawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={t('topbar.menuTitle')}
        closeLabel={t('topbar.closeMenu')}
        side="start"
        size="sm"
      >
        {sidebar(() => setMenuOpen(false))}
      </Drawer>
    </>
  );
}
