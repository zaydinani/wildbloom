import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import { Icon } from '../Icon';
import styles from './Accordion.module.scss';

export interface AccordionItem {
  id: string;
  title: ReactNode;
  content: ReactNode;
}

export interface AccordionProps {
  items: AccordionItem[];
  /** `single` closes the others when one opens; `multiple` lets several stay open. */
  type?: 'single' | 'multiple';
  /** ids of items open on first render. */
  defaultOpen?: string[];
  /** Heading level wrapping each title, for a correct document outline. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

/** Expandable list (FAQ, delivery details) built on <details>/<summary> — works without JS. */
export function Accordion({
  items,
  type = 'multiple',
  defaultOpen = [],
  headingLevel = 3,
  className,
}: AccordionProps) {
  const groupName = useId();
  const Heading = `h${headingLevel}` as const;

  return (
    <div className={cn(styles.accordion, className)}>
      {items.map((item) => (
        <details
          key={item.id}
          className={styles.accordionItem}
          name={type === 'single' ? groupName : undefined}
          open={defaultOpen.includes(item.id) || undefined}
        >
          <summary className={styles.accordionSummary}>
            <Heading className={styles.accordionTitle}>{item.title}</Heading>
            <Icon name="chevronDown" size="sm" className={styles.accordionChevron} />
          </summary>
          <div className={styles.accordionContent}>{item.content}</div>
        </details>
      ))}
    </div>
  );
}
