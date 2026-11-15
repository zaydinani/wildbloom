import type { ReactNode } from 'react';
import styles from './Topbar.module.scss';

export type TopbarProps = {
  /** Start of the bar, e.g. the button opening the mobile menu. */
  start?: ReactNode;
  /** The signed-in user's name. */
  userName: string;
  /** Their role, translated (e.g. "Propriétaire"). */
  roleLabel: string;
  /** End of the bar: language switcher, sign-out… */
  actions?: ReactNode;
};

/** Dashboard top bar: who is signed in, and account actions. */
export function Topbar({ start, userName, roleLabel, actions }: TopbarProps) {
  return (
    <header className={styles.topbar}>
      <div className={styles.topbarStart}>{start}</div>
      <div className={styles.topbarEnd}>
        <p className={styles.topbarUser}>
          <span className={styles.topbarUserName}>{userName}</span>
          <span className={styles.topbarUserRole}>{roleLabel}</span>
        </p>
        {actions}
      </div>
    </header>
  );
}
