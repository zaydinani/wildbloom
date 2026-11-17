'use client';

import { useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { Alert, Button, Textarea, useToast } from '@/components/ui';
import { useRouter } from '@/i18n/navigation';
import { useAdminClient } from '../../useAdminClient';
import { orderActionError, type OrderActionError } from '../orderActions';
import styles from './OrderNotesForm.module.scss';

export type OrderNotesFormProps = {
  orderId: string;
  notes: string | null;
};

/** Internal notes on an order, for the team only (never shown to the customer). */
export function OrderNotesForm({ orderId, notes }: OrderNotesFormProps) {
  const t = useTranslations('admin.orders');
  const client = useAdminClient();
  const router = useRouter();
  const { toast } = useToast();
  const [value, setValue] = useState(notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<OrderActionError | null>(null);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await client.patch(`/admin/orders/${orderId}/notes`, { notes: value });
      toast({ variant: 'success', title: t('notes.saved') });
      router.refresh();
    } catch (caught) {
      setError(orderActionError(caught));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className={styles.orderNotesForm} onSubmit={save}>
      {error && (
        <Alert variant="danger" title={t('errors.title')}>
          {t(`errors.${error}`)}
        </Alert>
      )}
      <Textarea
        id="order-notes"
        label={t('notes.label')}
        hint={t('notes.hint')}
        rows={4}
        maxLength={2000}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <div>
        <Button type="submit" variant="outline" loading={saving} disabled={value === (notes ?? '')}>
          {t('notes.save')}
        </Button>
      </div>
    </form>
  );
}
