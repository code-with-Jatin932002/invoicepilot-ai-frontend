import { Link, useLocation } from 'react-router-dom';
import { AuthLayout, linkClass } from '../../components/layout/AuthLayout';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Field';
import { PasswordField } from '../../components/ui/PasswordField';
import { useSubmit } from '../../hooks/useSubmit';
import { authenticate } from './session';

export function LoginPage() {
  const { state } = useLocation();
  const { onSubmit, pending, error, fieldError } = useSubmit((values) => authenticate('/auth/login', values));

  return (
    <AuthLayout
      title="Sign in"
      description="Welcome back. Continue with your invoices and orders."
      hasPreview
      footer={
        <>
          New here?{' '}
          <Link to="/register" state={state} className={linkClass}>
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {state?.notice && !error && <Alert tone="success">{state.notice}</Alert>}
        {error && <Alert>{error.message}</Alert>}
        <InputField label="Email" name="email" type="email" autoComplete="email" required error={fieldError('email')} />
        <PasswordField
          label="Password"
          name="password"
          autoComplete="current-password"
          required
          error={fieldError('password')}
        />
        <p className="text-right text-sm">
          <Link to="/forgot-password" className={linkClass}>
            Forgot your password?
          </Link>
        </p>
        <Button type="submit" pending={pending} className="w-full">
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
}
