'use client';

import { useState } from 'react';
import { nextStatuses, type OrderStatus, type OrderStatusTarget } from '@wildbloom/shared';
import { useTranslations } from 'next-intl';
import { ConfirmDialog } from '@/components/admin';
import { Alert, Button, Textarea } from '@/components/ui';
import { useRouter } from '@/i18n/navigation';
import { useAdminClient } from '../../useAdminClient';
import { orderActionError, type OrderActionError } from '../orderActions';
import styles from './OrderStatusActions.module.scss';

export type OrderStatusActionsProps = {
  orderId: string;
  status: OrderStatus;
};

/**
 * Buttons for the statuses the order can move to next (the same rule the API
 * enforces), with an optional note kept in the history. Cancelling asks first.
 */
export function OrderStatusActions({ orderId, status }: OrderStatusActionsProps) {
  const t = useTranslations('admin.orders');
  const client = useAdminClient();
  const router = useRouter();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<OrderStatus | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [error, setError] = useState<OrderActionError | null>(null);

  const options = nextStatuses(status);
  if (options.length === 0)
    return <p className={styles.orderStatusActionsDone}>{t('actions.final')}</p>;

  const change = async (to: OrderStatus) => {
    setBusy(to);
    setError(null);
    try {
      await client.patch(`/admin/orders/${orderId}/status`, {
        status: to,
        note: note || undefined,
      });
      setNote('');
      setConfirmCancel(false);
      router.refresh();
    } catch (caught) {
      setError(orderActionError(caught));
      setConfirmCancel(false);
    } finally {
      setBusy(null);
    }
  };

  const forward = options.filter(
    (option): option is Exclude<OrderStatusTarget, 'CANCELLED'> => option !== 'CANCELLED',
  );

  return (
    <div className={styles.orderStatusActions}>
      {error && (
        <Alert variant="danger" title={t('errors.title')}>
          {t(`errors.${error}`)}
        </Alert>
      )}
      <Textarea
        id="order-status-note"
        label={t('actions.note')}
        hint={t('actions.noteHint')}
        rows={2}
        maxLength={500}
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      <div className={styles.orderStatusActionsButtons}>
        {forward.map((to) => (
          <Button
            key={to}
            onClick={() => change(to)}
            loading={busy === to}
            disabled={busy !== null}
          >
            {t(`actions.to.${to}`)}
          </Button>
        ))}
        {options.includes('CANCELLED') && (
          <Button variant="outline" onClick={() => setConfirmCancel(true)} disabled={busy !== null}>
            {t('actions.to.CANCELLED')}
          </Button>
        )}
      </div>
      <ConfirmDialog
        open={confirmCancel}
        title={t('actions.cancelTitle')}
        description={t('actions.cancelText')}
        confirmLabel={t('actions.cancelConfirm')}
        cancelLabel={t('actions.cancelKeep')}
        closeLabel={t('actions.close')}
        tone="danger"
        busy={busy === 'CANCELLED'}
        onConfirm={() => change('CANCELLED')}
        onCancel={() => setConfirmCancel(false)}
      />
    </div>
  );
}
