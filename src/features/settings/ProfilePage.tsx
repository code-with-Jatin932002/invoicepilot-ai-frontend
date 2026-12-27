import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Field';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { PasswordField } from '../../components/ui/PasswordField';
import { useSubmit } from '../../hooks/useSubmit';
import { useToast } from '../../hooks/useToast';
import { api } from '../../lib/api';
import { useSession } from '../auth/hooks';
import { updateSession } from '../auth/session';

function DetailsForm() {
  const { user } = useSession();
  const toast = useToast();
  const { onSubmit, pending, error, fieldError } = useSubmit(async ({ name }) => {
    await updateSession('patch', '/auth/me', { name });
    toast('Profile saved');
  });
  return (
    <form onSubmit={onSubmit} className="max-w-sm space-y-4">
      {error && <Alert>{error.message}</Alert>}
      <InputField label="Name" name="name" defaultValue={user.name} required error={fieldError('name')} />
      <InputField label="Email" value={user.email} disabled readOnly />
      <Button type="submit" pending={pending}>
        Save profile
      </Button>
    </form>
  );
}

function PasswordForm() {
  const toast = useToast();
  const { onSubmit, pending, error, fieldError } = useSubmit(async (values, form) => {
    await api.post('/auth/change-password', values);
    form.reset();
    toast('Password changed. Your other devices were signed out.');
  });
  return (
    <form onSubmit={onSubmit} className="max-w-sm space-y-4">
      {error && <Alert>{error.message}</Alert>}
      <PasswordField
        label="Current password"
        name="currentPassword"
        autoComplete="current-password"
        required
        error={fieldError('currentPassword')}
      />
      <PasswordField
        label="New password"
        name="newPassword"
        autoComplete="new-password"
        minLength={10}
        required
        hint="At least 10 characters."
        error={fieldError('newPassword')}
      />
      <Button type="submit" pending={pending}>
        Change password
      </Button>
    </form>
  );
}

export function Component() {
  return (
    <>
      <PageHeader title="Profile" />
      <Panel title="Your details">
        <DetailsForm />
      </Panel>
      <Panel title="Password">
        <PasswordForm />
      </Panel>
    </>
  );
}
