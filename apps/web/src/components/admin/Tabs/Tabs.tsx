'use client';

import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import styles from './Tabs.module.scss';

export type TabItem = {
  id: string;
  label: ReactNode;
  content: ReactNode;
  /** Marks the tab (e.g. a field inside has an error). */
  flagged?: boolean;
};

export type TabsProps = {
  /** Accessible name of the tab list. */
  label: string;
  tabs: TabItem[];
  value: string;
  onChange: (id: string) => void;
  /** Read out with a flagged tab, e.g. "contains errors". */
  flaggedLabel?: string;
  className?: string;
};

/**
 * Tabs with arrow-key navigation (WAI-ARIA tabs pattern). Every panel stays
 * mounted and is only hidden, so what was typed in another tab is kept.
 */
export function Tabs({ label, tabs, value, onChange, flaggedLabel, className }: TabsProps) {
  const baseId = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = tabs.findIndex((tab) => tab.id === value);
    const step = { ArrowRight: 1, ArrowLeft: -1, Home: -index, End: tabs.length - 1 - index }[
      event.key
    ];
    if (step === undefined) return;
    event.preventDefault();
    const next = (index + step + tabs.length) % tabs.length;
    onChange(tabs[next]!.id);
    buttons.current[next]?.focus();
  };

  return (
    <div className={clsx(styles.tabs, className)}>
      <div role="tablist" aria-label={label} className={styles.tabsList} onKeyDown={onKeyDown}>
        {tabs.map((tab, index) => {
          const selected = tab.id === value;
          return (
            <button
              key={tab.id}
              ref={(element) => {
                buttons.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              className={clsx(styles.tabsTab, selected && styles.tabsTabIsSelected)}
              onClick={() => onChange(tab.id)}
            >
              {tab.label}
              {tab.flagged && (
                <span className={styles.tabsFlag} role="img" aria-label={flaggedLabel} />
              )}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${baseId}-panel-${tab.id}`}
          aria-labelledby={`${baseId}-tab-${tab.id}`}
          hidden={tab.id !== value}
          className={styles.tabsPanel}
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
