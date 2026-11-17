import type { OrderStatus } from '@wildbloom/shared';
import { Badge, type BadgeVariant } from '@/components/ui';

/** One colour per stage, so a list of orders reads at a glance. */
const variantByStatus: Record<OrderStatus, BadgeVariant> = {
  PENDING: 'warning',
  CONFIRMED: 'info',
  PREPARING: 'secondary',
  OUT_FOR_DELIVERY: 'primary',
  DELIVERED: 'success',
  CANCELLED: 'neutral',
};

export type StatusBadgeProps = {
  status: OrderStatus;
  /** The status, translated. */
  label: string;
  className?: string;
};

/** An order's status as a coloured badge. */
export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  return (
    <Badge variant={variantByStatus[status]} className={className}>
      {label}
    </Badge>
  );
}
