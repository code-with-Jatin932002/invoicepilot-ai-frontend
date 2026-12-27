import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout, linkClass } from '../../components/layout/AuthLayout';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { useSubmit } from '../../hooks/useSubmit';
import { readLinkToken, useSession } from './hooks';
import { updateSession } from './session';

export function AcceptInvitationPage() {
  const token = readLinkToken(useLocation().hash);
  const { user } = useSession();
  const navigate = useNavigate();
  const { onSubmit, pending, error } = useSubmit(async () => {
    await updateSession('post', '/organizations/invitations/accept', { token });
    navigate('/', { replace: true });
  });
  return (
    <AuthLayout
      title="Join organization"
      description="Accept the invitation to work with your team."
      hasPreview
      footer={
        <Link to="/" className={linkClass}>
          Go to home
        </Link>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {error && <Alert>{error.message}</Alert>}
        <p className="text-sm text-muted">You are signed in as {user.email}.</p>
        <Button type="submit" pending={pending} disabled={!token} className="w-full">
          Accept invitation
        </Button>
      </form>
    </AuthLayout>
  );
}
