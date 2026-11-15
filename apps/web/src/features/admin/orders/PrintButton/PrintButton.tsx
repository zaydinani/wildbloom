'use client';

import { Button } from '@/components/ui';

export type PrintButtonProps = { label: string };

/** Opens the browser's print dialog; the page's print styles show only the delivery slip. */
export function PrintButton({ label }: PrintButtonProps) {
  return (
    <Button variant="outline" iconStart="truck" onClick={() => window.print()}>
      {label}
    </Button>
  );
}
