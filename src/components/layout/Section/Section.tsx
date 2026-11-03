import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import { Container, type ContainerProps } from '../Container';
import styles from './Section.module.css';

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
      className={cn(styles.root, styles[`spacing-${spacing}`], styles[tone], className)}
    >
      <Container size={containerSize}>
        {hasHeader && (
          <header className={cn(styles.header, styles[align])}>
            <div className={styles.heading}>
              {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
              {title && (
                <Heading id={titleId} className={styles.title}>
                  {title}
                </Heading>
              )}
              {description && <p className={styles.description}>{description}</p>}
            </div>
            {action && <div className={styles.action}>{action}</div>}
          </header>
        )}
        {children}
      </Container>
    </section>
  );
}
