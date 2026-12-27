import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout, linkClass } from '../../components/layout/AuthLayout';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { PasswordField } from '../../components/ui/PasswordField';
import { useSubmit } from '../../hooks/useSubmit';
import { api } from '../../lib/api';
import { readLinkToken } from './hooks';
import { endSession } from './session';

export function ResetPasswordPage() {
  const token = readLinkToken(useLocation().hash);
  const navigate = useNavigate();
  const { onSubmit, pending, error, fieldError } = useSubmit(async ({ password }) => {
    await api.post('/auth/reset-password', { token, password });
    // The reset ended every session, including one in this browser.
    endSession();
    navigate('/login', { replace: true, state: { notice: 'Password changed. Sign in with your new password.' } });
  });

  return (
    <AuthLayout
      title="Choose a new password"
      description="You will be signed out on all your devices."
      hasPreview
      footer={
        <Link to="/forgot-password" className={linkClass}>
          Request a new link
        </Link>
      }
    >
      {token ? (
        <form onSubmit={onSubmit} className="space-y-4">
          {error && <Alert>{error.message}</Alert>}
          <PasswordField
            label="New password"
            name="password"
            autoComplete="new-password"
            minLength={10}
            required
            hint="At least 10 characters."
            error={fieldError('password')}
          />
          <Button type="submit" pending={pending} className="w-full">
            Change password
          </Button>
        </form>
      ) : (
        <Alert>This reset link is incomplete. Request a new one.</Alert>
      )}
    </AuthLayout>
  );
}
