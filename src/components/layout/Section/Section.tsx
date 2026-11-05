import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import { Container, type ContainerProps } from '../Container';
import styles from './Section.module.scss';

const spacingClass = {
  none: styles.sectionSpacingNone,
  sm: styles.sectionSpacingSm,
  md: styles.sectionSpacingMd,
  lg: styles.sectionSpacingLg,
};

const toneClass = {
  default: styles.sectionToneDefault,
  muted: styles.sectionToneMuted,
  soft: styles.sectionToneSoft,
};

const alignClass = {
  start: undefined,
  center: styles.sectionAlignCenter,
};

export interface SectionProps {
  children?: ReactNode;
  /** Small label above the title. */
  eyebrow?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  /** Shown next to the title on wide screens (e.g. a "See all" link). */
  action?: ReactNode;
  headingLevel?: 1 | 2 | 3;
  /** Vertical padding. */
  spacing?: 'none' | 'sm' | 'md' | 'lg';
  /** Background. */
  tone?: 'default' | 'muted' | 'soft';
  align?: 'start' | 'center';
  containerSize?: ContainerProps['size'];
  id?: string;
  className?: string;
}

/** Page band with an optional header (eyebrow, title, description, action). */
export function Section({
  children,
  eyebrow,
  title,
  description,
  action,
  headingLevel = 2,
  spacing = 'md',
  tone = 'default',
  align = 'start',
  containerSize = 'lg',
  id,
  className,
}: SectionProps) {
  const titleId = useId();
  const Heading = `h${headingLevel}` as const;
  const hasHeader = Boolean(eyebrow || title || description || action);

  return (
    <section
      id={id}
      aria-labelledby={title ? titleId : undefined}
      className={cn(spacingClass[spacing], toneClass[tone], className)}
    >
      <Container size={containerSize}>
        {hasHeader && (
          <header className={cn(styles.sectionHeader, alignClass[align])}>
            <div className={styles.sectionHeading}>
              {eyebrow && <p className={styles.sectionEyebrow}>{eyebrow}</p>}
              {title && (
                <Heading id={titleId} className={styles.sectionTitle}>
                  {title}
                </Heading>
              )}
              {description && <p className={styles.sectionDescription}>{description}</p>}
            </div>
            {action && <div className={styles.sectionAction}>{action}</div>}
          </header>
        )}
        {children}
      </Container>
    </section>
  );
}
