'use client';

import { useState, type FormEvent } from 'react';
import type { AdminTimeSlot } from '@wildbloom/shared';
import { useTranslations } from 'next-intl';
import { ConfirmDialog } from '@/components/admin';
import { Alert, Badge, Button, Checkbox, IconButton, Input, useToast } from '@/components/ui';
import { useRouter } from '@/i18n/navigation';
import { formErrorCode, type FormErrorCode } from '../../formErrors';
import { useAdminClient } from '../../useAdminClient';
import { useAdminForm } from '../../useAdminForm';
import {
  emptySlotValues,
  moveSlot,
  slotToValues,
  valuesToTimeSlot,
  type TimeSlotValues,
} from '../settingsForm';
import formStyles from '../../adminForm.module.scss';
import styles from './TimeSlotsEditor.module.scss';

export type TimeSlotsEditorProps = { slots: AdminTimeSlot[] };

/**
 * The delivery time slots: edit, switch off, delete, reorder, add. Past
 * orders keep their own copy of their slot, so changes only affect new ones.
 */
export function TimeSlotsEditor({ slots }: TimeSlotsEditorProps) {
  const t = useTranslations('admin.delivery.slots');
  const tForm = useTranslations('admin.form');
  const client = useAdminClient();
  const router = useRouter();
  const [moving, setMoving] = useState(false);
  const [error, setError] = useState<FormErrorCode | null>(null);
  const ids = slots.map((slot) => slot.id);

  const move = async (id: string, offset: -1 | 1) => {
    setMoving(true);
    setError(null);
    try {
      await client.put('/admin/delivery/slots/order', { ids: moveSlot(ids, id, offset) });
      router.refresh();
    } catch (caught) {
      setError(formErrorCode(caught));
    } finally {
      setMoving(false);
    }
  };

  return (
    <section className={formStyles.adminFormSection} aria-labelledby="slots">
      <h2 id="slots" className={formStyles.adminFormHeading}>
        {t('title')}
      </h2>
      <p className={formStyles.adminFormHint}>{t('hint')}</p>
      {error && (
        <Alert variant="danger" title={tForm('errorsTitle')}>
          {tForm(`errors.${error}`)}
        </Alert>
      )}
      <ol className={styles.timeSlotsEditorList}>
        {slots.map((slot, index) => (
          <li key={slot.id} className={styles.timeSlotsEditorItem}>
            <div className={styles.timeSlotsEditorMove}>
              <IconButton
                icon="chevronUp"
                size="sm"
                label={t('moveUp', { key: slot.key })}
                disabled={index === 0 || moving}
                onClick={() => move(slot.id, -1)}
              />
              <IconButton
                icon="chevronDown"
                size="sm"
                label={t('moveDown', { key: slot.key })}
                disabled={index === slots.length - 1 || moving}
                onClick={() => move(slot.id, 1)}
              />
            </div>
            {/* Keyed by the saved values: a refresh after saving starts from them. */}
            <SlotForm key={JSON.stringify(slot)} slot={slot} />
          </li>
        ))}
        <li className={styles.timeSlotsEditorItem}>
          <SlotForm />
        </li>
      </ol>
    </section>
  );
}

/** One slot's fields, saved on their own; without `slot`, the "add a slot" row. */
function SlotForm({ slot }: { slot?: AdminTimeSlot }) {
  const t = useTranslations('admin.delivery.slots');
  const tForm = useTranslations('admin.form');
  const client = useAdminClient();
  const router = useRouter();
  const { toast } = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const form = useAdminForm({
    initial: slot ? slotToValues(slot) : emptySlotValues(),
    check: valuesToTimeSlot,
  });
  const { values, setValues, fieldError } = form;
  const set = (changes: Partial<TimeSlotValues>) =>
    setValues((current) => ({ ...current, ...changes }));
  const prefix = `slot-${slot?.id ?? 'new'}`;

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await form.submit(async (input) => {
      if (slot) await client.put(`/admin/delivery/slots/${slot.id}`, input);
      else await client.post('/admin/delivery/slots', input);
      form.reset(slot ? values : emptySlotValues());
      toast({ variant: 'success', title: slot ? tForm('saved') : t('added') });
      router.refresh();
    });
  };

  const remove = () =>
    form.run('delete', async () => {
      try {
        await client.delete(`/admin/delivery/slots/${slot!.id}`);
      } finally {
        setConfirmDelete(false);
      }
      form.markSaved();
      toast({ variant: 'success', title: t('deleted') });
      router.refresh();
    });

  return (
    <form
      className={styles.timeSlotsEditorForm}
      onSubmit={save}
      noValidate
      aria-label={slot ? t('slotLabel', { key: slot.key }) : t('newLabel')}
    >
      {!slot && <p className={styles.timeSlotsEditorNew}>{t('new')}</p>}
      {form.serverError && (
        <Alert variant="danger" title={tForm('errorsTitle')}>
          {tForm(`errors.${form.serverError}`)}
        </Alert>
      )}
      <div className={styles.timeSlotsEditorFields}>
        <Input
          id={`${prefix}-key`}
          size="sm"
          label={t('key')}
          dir="ltr"
          maxLength={40}
          value={values.key}
          error={fieldError('key')}
          onChange={(event) => set({ key: event.target.value })}
        />
        <Input
          id={`${prefix}-start`}
          size="sm"
          type="time"
          label={t('start')}
          value={values.startTime}
          error={fieldError('startTime')}
          onChange={(event) => set({ startTime: event.target.value })}
        />
        <Input
          id={`${prefix}-end`}
          size="sm"
          type="time"
          label={t('end')}
          value={values.endTime}
          error={fieldError('endTime')}
          onChange={(event) => set({ endTime: event.target.value })}
        />
        <Checkbox
          id={`${prefix}-active`}
          label={t('active')}
          checked={values.active}
          onChange={(event) => set({ active: event.target.checked })}
        />
      </div>
      <div className={styles.timeSlotsEditorActions}>
        {slot && !slot.active && <Badge size="sm">{t('inactive')}</Badge>}
        {slot && (
          <Button
            variant="ghost"
            size="sm"
            iconStart="trash"
            disabled={form.busy !== null}
            onClick={() => setConfirmDelete(true)}
          >
            {tForm('delete')}
          </Button>
        )}
        <Button
          type="submit"
          size="sm"
          variant={slot ? 'outline' : 'primary'}
          loading={form.busy === 'save'}
          disabled={form.busy !== null || (Boolean(slot) && !form.dirty)}
        >
          {slot ? tForm('save') : t('add')}
        </Button>
      </div>
      {slot && (
        <ConfirmDialog
          open={confirmDelete}
          title={t('deleteTitle', { key: slot.key })}
          description={t('deleteText')}
          confirmLabel={t('deleteConfirm')}
          cancelLabel={tForm('cancel')}
          closeLabel={tForm('close')}
          tone="danger"
          busy={form.busy === 'delete'}
          onConfirm={remove}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </form>
  );
}
