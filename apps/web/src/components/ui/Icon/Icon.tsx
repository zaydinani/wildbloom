import type { SVGAttributes } from 'react';
import clsx from 'clsx';
import { directionalIcons, icons, type IconName } from './icons';
import styles from './Icon.module.scss';

const sizeClass = {
  sm: styles.iconSizeSm,
  md: styles.iconSizeMd,
  lg: styles.iconSizeLg,
};

export type IconSize = 'sm' | 'md' | 'lg';

export type IconProps = Omit<SVGAttributes<SVGSVGElement>, 'children'> & {
  name: IconName;
  /** sm = 16px, md = 20px, lg = 24px. */
  size?: IconSize;
  /** Accessible name. Omit for decorative icons (they are hidden from screen readers). */
  label?: string;
  className?: string;
};

/** Inline SVG icon. Color follows the surrounding text (`currentColor`). */
export function Icon({ name, size = 'md', label, className, ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={clsx(
        styles.icon,
        sizeClass[size],
        directionalIcons.has(name) && styles.iconIsDirectional,
        className,
      )}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      {...rest}
    >
      {icons[name]}
    </svg>
  );
}
