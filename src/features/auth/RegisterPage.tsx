import { Link, useLocation } from 'react-router-dom';
import { AuthLayout, linkClass } from '../../components/layout/AuthLayout';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Field';
import { PasswordField } from '../../components/ui/PasswordField';
import { useSubmit } from '../../hooks/useSubmit';
import { authenticate } from './session';

export function RegisterPage() {
  const { state } = useLocation();
  const isInvited = state?.from?.pathname === '/accept-invitation';
  const { onSubmit, pending, error, fieldError } = useSubmit((values) => authenticate('/auth/register', values));

  return (
    <AuthLayout
      title="Create your account"
      description={
        isInvited
          ? 'Then you can accept the invitation of your organization.'
          : 'This also creates your organization. You can invite your team afterwards.'
      }
      hasPreview
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" state={state} className={linkClass}>
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {error && <Alert>{error.message}</Alert>}
        <InputField label="Your name" name="name" autoComplete="name" required error={fieldError('name')} />
        <InputField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          hint={isInvited ? 'Use the address your invitation was sent to.' : undefined}
          error={fieldError('email')}
        />
        {!isInvited && (
          <InputField
            label="Organization name"
            name="organizationName"
            autoComplete="organization"
            required
            error={fieldError('organizationName')}
          />
        )}
        <PasswordField
          label="Password"
          name="password"
          autoComplete="new-password"
          minLength={10}
          required
          hint="At least 10 characters."
          error={fieldError('password')}
        />
        <Button type="submit" pending={pending} className="w-full">
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}
