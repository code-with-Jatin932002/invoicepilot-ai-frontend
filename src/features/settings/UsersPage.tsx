import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { ActionDialog } from '../../components/ui/ActionDialog';
import { Button } from '../../components/ui/Button';
import { DataTable, type Column } from '../../components/ui/DataTable';
import { InputField, SelectField } from '../../components/ui/Field';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { QueryView } from '../../components/ui/States';
import { useToast } from '../../hooks/useToast';
import { toApiError } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { useSession } from '../auth/hooks';
import { reloadSession } from '../auth/session';
import { ORG_ROLES, ROLE_LABELS } from '../auth/types';
import {
  useCancelInvitationMutation,
  useChangeRoleMutation,
  useInviteMutation,
  useListInvitationsQuery,
  useListMembersQuery,
  useRemoveMemberMutation,
  type Invitation,
  type Member,
} from './api';

const roleOptions = ORG_ROLES.map((value) => ({ value, label: ROLE_LABELS[value] }));

export function Component() {
  const { user } = useSession();
  const members = useListMembersQuery();
  const invitations = useListInvitationsQuery();
  const [changeRole] = useChangeRoleMutation();
  const [removeMember] = useRemoveMemberMutation();
  const [invite] = useInviteMutation();
  const [cancelInvitation] = useCancelInvitationMutation();
  const [isInviting, setIsInviting] = useState(false);
  const [removing, setRemoving] = useState<Member | null>(null);
  const toast = useToast();

  // Changing yourself can take away access to this page.
  const afterChange = async (member: Member) => {
    if (member.user.id === user.id) await reloadSession();
  };
  const run = (action: Promise<unknown>, message: string) =>
    void action.then(
      () => toast(message),
      (err: unknown) => toast(toApiError(err).message, 'error'),
    );

  const memberColumns: Column<Member>[] = [
    { header: 'Name', cell: (m) => (m.user.id === user.id ? `${m.user.name} (you)` : m.user.name) },
    { header: 'Email', cell: (m) => m.user.email },
    { header: 'Joined', cell: (m) => formatDate(m.createdAt) },
    {
      header: 'Role',
      actions: true,
      cell: (m) => (
        <div className="flex items-center gap-2 md:justify-end">
          <div className="w-48">
            <SelectField
              label={`Role of ${m.user.name}`}
              hideLabel
              value={m.role}
              options={roleOptions}
              onChange={(e) =>
                run(
                  changeRole({ id: m.id, role: e.target.value })
                    .unwrap()
                    .then(() => afterChange(m)),
                  `Role of ${m.user.name} changed`,
                )
              }
            />
          </div>
          <Button variant="danger" size="sm" aria-label={`Remove ${m.user.name}`} onClick={() => setRemoving(m)}>
            Remove
          </Button>
        </div>
      ),
    },
  ];

  const invitationColumns: Column<Invitation>[] = [
    { header: 'Email', cell: (i) => i.email },
    { header: 'Role', cell: (i) => ROLE_LABELS[i.role] },
    { header: 'Expires', cell: (i) => formatDate(i.expiresAt) },
    {
      header: 'Actions',
      actions: true,
      cell: (i) => (
        <div className="md:text-right">
          <Button
            variant="danger"
            size="sm"
            aria-label={`Cancel invitation for ${i.email}`}
            onClick={() => run(cancelInvitation(i.id).unwrap(), 'Invitation cancelled')}
          >
            Cancel invitation
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Users"
        actions={
          <Button onClick={() => setIsInviting(true)}>
            <UserPlus size={16} aria-hidden />
            Invite user
          </Button>
        }
      />
      <Panel title="Members" flush>
        <QueryView query={members}>
          {(data) => <DataTable caption="Members" rows={data.members} columns={memberColumns} />}
        </QueryView>
      </Panel>
      <Panel title="Pending invitations" flush>
        <QueryView query={invitations}>
          {(data) =>
            data.invitations.length ? (
              <DataTable caption="Pending invitations" rows={data.invitations} columns={invitationColumns} />
            ) : (
              <p className="px-5 pb-5 text-sm text-muted">Nobody has an open invitation.</p>
            )
          }
        </QueryView>
      </Panel>

      {isInviting && (
        <ActionDialog
          title="Invite user"
          confirmLabel="Send invitation"
          onClose={() => setIsInviting(false)}
          onConfirm={async (values) => {
            await invite(values).unwrap();
            toast(`Invitation sent to ${values.email}`);
          }}
        >
          <InputField label="Email" name="email" type="email" required autoComplete="off" />
          <SelectField label="Role" name="role" options={roleOptions} defaultValue="FINANCE_EXECUTIVE" />
        </ActionDialog>
      )}
      {removing && (
        <ActionDialog
          title="Remove user"
          confirmLabel="Remove user"
          onClose={() => setRemoving(null)}
          onConfirm={async () => {
            await removeMember(removing.id).unwrap();
            toast(`${removing.user.name} was removed`);
            await afterChange(removing);
          }}
        >
          <p>{removing.user.name} will lose access to this organization immediately.</p>
        </ActionDialog>
      )}
    </>
  );
}
