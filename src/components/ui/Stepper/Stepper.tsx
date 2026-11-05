import { cn } from '@/lib/utils/cn';
import { Icon } from '../Icon';
import styles from './Stepper.module.scss';

const stateClass = {
  done: styles.stepperIsDone,
  current: styles.stepperIsCurrent,
  upcoming: styles.stepperIsUpcoming,
};

export interface StepperProps {
  steps: string[];
  /** Index of the current step (0-based). */
  current: number;
  /** Accessible name, e.g. "Étapes de la commande". */
  label: string;
  /** Lets the user jump back to a completed step. */
  onStepClick?: (index: number) => void;
  className?: string;
}

/** Numbered progress indicator for multi-step flows. Completed steps can be revisited. */
export function Stepper({ steps, current, label, onStepClick, className }: StepperProps) {
  return (
    <nav aria-label={label} className={className}>
      <ol className={styles.stepperList}>
        {steps.map((step, index) => {
          const state = index < current ? 'done' : index === current ? 'current' : 'upcoming';
          const content = (
            <>
              <span className={styles.stepperMarker} aria-hidden="true">
                {state === 'done' ? <Icon name="check" size="sm" /> : index + 1}
              </span>
              <span className={styles.stepperLabel}>{step}</span>
            </>
          );
          return (
            <li
              key={step}
              className={cn(styles.stepperStep, stateClass[state])}
              aria-current={state === 'current' ? 'step' : undefined}
            >
              {state === 'done' && onStepClick ? (
                <button
                  type="button"
                  className={styles.stepperButton}
                  onClick={() => onStepClick(index)}
                >
                  {content}
                </button>
              ) : (
                <span className={styles.stepperButton}>{content}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
