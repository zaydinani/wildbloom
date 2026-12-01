'use client';

import { useState, type FormEvent } from 'react';
import {
  createUserSchema,
  resetPasswordSchema,
  roles,
  type AdminUser,
  type Role,
} from '@wildbloom/shared';
import { useTranslations } from 'next-intl';
import { ConfirmDialog, DataTable, type DataTableColumn } from '@/components/admin';
import { Alert, Badge, Button, Input, Modal, Select, useToast } from '@/components/ui';
import { useRouter } from '@/i18n/navigation';
import { checkForm, formErrorCode, type FormErrorCode } from '../../formErrors';
import { useAdminClient } from '../../useAdminClient';
import { useAdminForm } from '../../useAdminForm';
import formStyles from '../../adminForm.module.scss';
import styles from './UsersManager.module.scss';

export type UsersManagerProps = {
  users: AdminUser[];
  /** The signed-in owner: their own row has no role or access actions. */
  currentUserId: string;
};

type Pending =
  | { kind: 'role'; user: AdminUser; role: Role }
  | { kind: 'active'; user: AdminUser; active: boolean };

/**
 * Dashboard accounts (owner only): add someone, change a role, switch an
 * account off or on, set a new password. The API refuses changes to your own
 * role or access, and anything that would leave the shop without an active owner.
 */
export function UsersManager({ users, currentUserId }: UsersManagerProps) {
  const t = useTranslations('admin.users');
  const tRoles = useTranslations('admin.roles');
  const tForm = useTranslations('admin.form');
  const client = useAdminClient();
  const router = useRouter();
  const { toast } = useToast();
  const [pending, setPending] = useState<Pending | null>(null);
  const [resetFor, setResetFor] = useState<AdminUser | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<FormErrorCode | null>(null);

  const apply = async () => {
    if (!pending) return;
    setBusy(true);
    setError(null);
    try {
      const body = pending.kind === 'role' ? { role: pending.role } : { active: pending.active };
      await client.patch(`/admin/users/${pending.user.id}`, body);
      toast({ variant: 'success', title: tForm('saved') });
      router.refresh();
    } catch (caught) {
      setError(formErrorCode(caught));
    } finally {
      setBusy(false);
      setPending(null);
    }
  };

  const columns: DataTableColumn<AdminUser>[] = [
    {
      key: 'name',
      header: t('columns.name'),
      cell: (user) => (
        <>
          <span className={styles.usersManagerName}>{user.name}</span>
          {user.id === currentUserId && (
            <Badge size="sm" className={styles.usersManagerBadge}>
              {t('you')}
            </Badge>
          )}
          <span className={styles.usersManagerMuted} dir="ltr">
            {user.email}
          </span>
        </>
      ),
    },
    {
      key: 'role',
      header: t('columns.role'),
      cell: (user) => tRoles(user.role),
    },
    {
      key: 'active',
      header: t('columns.access'),
      cell: (user) => (user.active ? t('active') : <Badge size="sm">{t('inactive')}</Badge>),
    },
    {
      key: 'actions',
      header: t('columns.actions'),
      cell: (user) => (
        <div className={styles.usersManagerActions}>
          {user.id !== currentUserId && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setPending({
                    kind: 'role',
                    user,
                    role: user.role === 'OWNER' ? 'STAFF' : 'OWNER',
                  })
                }
              >
                {user.role === 'OWNER' ? t('makeStaff') : t('makeOwner')}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setPending({ kind: 'active', user, active: !user.active })}
              >
                {user.active ? t('deactivate') : t('reactivate')}
              </Button>
            </>
          )}
          <Button size="sm" variant="ghost" onClick={() => setResetFor(user)}>
            {t('resetPassword')}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className={formStyles.adminForm}>
      {error && (
        <Alert variant="danger" title={tForm('errorsTitle')}>
          {tForm(`errors.${error}`)}
        </Alert>
      )}
      <DataTable
        caption={t('title')}
        columns={columns}
        rows={users}
        getRowKey={(user) => user.id}
        emptyState={t('empty')}
      />

      <CreateUserForm />

      <ConfirmDialog
        open={pending !== null}
        title={
          pending?.kind === 'role'
            ? t('confirmRoleTitle', { name: pending.user.name, role: tRoles(pending.role) })
            : pending?.active
              ? t('confirmReactivateTitle', { name: pending.user.name })
              : t('confirmDeactivateTitle', { name: pending?.user.name ?? '' })
        }
        description={
          pending?.kind === 'role'
            ? t(pending.role === 'OWNER' ? 'confirmOwnerText' : 'confirmStaffText')
            : pending?.active
              ? t('confirmReactivateText')
              : t('confirmDeactivateText')
        }
        confirmLabel={t('confirm')}
        cancelLabel={tForm('cancel')}
        closeLabel={tForm('close')}
        tone={pending?.kind === 'active' && !pending.active ? 'danger' : 'default'}
        busy={busy}
        onConfirm={apply}
        onCancel={() => setPending(null)}
      />

      {resetFor && (
        <ResetPasswordDialog
          key={resetFor.id}
          user={resetFor}
          isSelf={resetFor.id === currentUserId}
          onClose={() => setResetFor(null)}
        />
      )}
    </div>
  );
}

const emptyUser = { name: '', email: '', role: 'STAFF' as Role, password: '' };

/** Adds an account; the owner passes the first password on to its holder. */
function CreateUserForm() {
  const t = useTranslations('admin.users');
  const tRoles = useTranslations('admin.roles');
  const tForm = useTranslations('admin.form');
  const client = useAdminClient();
  const router = useRouter();
  const { toast } = useToast();
  const form = useAdminForm({
    initial: emptyUser,
    check: (values: typeof emptyUser) => checkForm(createUserSchema, values),
  });
  const { values, setValues, fieldError } = form;

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await form.submit(async (input) => {
      await client.post('/admin/users', input);
      form.reset(emptyUser);
      toast({ variant: 'success', title: t('created', { name: input.name }) });
      router.refresh();
    });
  };

  return (
    <form
      className={formStyles.adminFormSection}
      onSubmit={save}
      noValidate
      aria-labelledby="new-user"
    >
      <h2 id="new-user" className={formStyles.adminFormHeading}>
        {t('new')}
      </h2>
      {form.serverError && (
        <Alert variant="danger" title={tForm('errorsTitle')}>
          {tForm(`errors.${form.serverError}`)}
        </Alert>
      )}
      <div className={formStyles.adminFormRow}>
        <Input
          id="user-name"
          label={t('name')}
          required
          maxLength={80}
          value={values.name}
          error={fieldError('name')}
          onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))}
        />
        <Input
          id="user-email"
          type="email"
          dir="ltr"
          label={t('email')}
          required
          value={values.email}
          error={fieldError('email')}
          onChange={(event) => setValues((current) => ({ ...current, email: event.target.value }))}
        />
        <Select
          id="user-role"
          label={t('role')}
          hint={t('roleHint')}
          value={values.role}
          onChange={(event) =>
            setValues((current) => ({ ...current, role: event.target.value as Role }))
          }
          options={roles.map((role) => ({ value: role, label: tRoles(role) }))}
        />
        <Input
          id="user-password"
          type="password"
          autoComplete="new-password"
          label={t('password')}
          hint={t('passwordHint')}
          required
          value={values.password}
          error={fieldError('password')}
          onChange={(event) =>
            setValues((current) => ({ ...current, password: event.target.value }))
          }
        />
      </div>
      <div className={formStyles.adminFormToolbar}>
        <Button type="submit" loading={form.busy === 'save'} disabled={form.busy !== null}>
          {t('create')}
        </Button>
      </div>
    </form>
  );
}

/** Sets a new password for someone; their open sessions end. */
function ResetPasswordDialog({
  user,
  isSelf,
  onClose,
}: {
  user: AdminUser;
  isSelf: boolean;
  onClose: () => void;
}) {
  const t = useTranslations('admin.users');
  const tForm = useTranslations('admin.form');
  const client = useAdminClient();
  const { toast } = useToast();
  const form = useAdminForm({
    initial: { password: '' },
    check: (values: { password: string }) => checkForm(resetPasswordSchema, values),
  });

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const ok = await form.submit(async (input) => {
      await client.post(`/admin/users/${user.id}/reset-password`, input);
    });
    if (ok) {
      form.markSaved();
      toast({ variant: 'success', title: t('passwordReset', { name: user.name }) });
      onClose();
      // Your own sessions end too: sign in again with the new password.
      if (isSelf) window.location.assign(window.location.href);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={t('resetTitle', { name: user.name })}
      description={isSelf ? t('resetSelfText') : t('resetText')}
      closeLabel={tForm('close')}
      size="sm"
    >
      <form className={formStyles.adminFormFields} onSubmit={save} noValidate>
        {form.serverError && (
          <Alert variant="danger" title={tForm('errorsTitle')}>
            {tForm(`errors.${form.serverError}`)}
          </Alert>
        )}
        <Input
          id="reset-password"
          type="password"
          autoComplete="new-password"
          label={t('newPassword')}
          hint={t('passwordHint')}
          required
          value={form.values.password}
          error={form.fieldError('password')}
          onChange={(event) => form.setValues({ password: event.target.value })}
        />
        <div className={formStyles.adminFormToolbar}>
          <Button type="submit" loading={form.busy === 'save'} disabled={form.busy !== null}>
            {t('setPassword')}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            {tForm('cancel')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
