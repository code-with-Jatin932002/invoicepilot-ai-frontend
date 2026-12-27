import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout, linkClass } from '../../components/layout/AuthLayout';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Field';
import { useSubmit } from '../../hooks/useSubmit';
import { api } from '../../lib/api';

export function ForgotPasswordPage() {
  const [notice, setNotice] = useState('');
  const { onSubmit, pending, error, fieldError } = useSubmit(async (values) => {
    const { data } = await api.post<{ message: string }>('/auth/forgot-password', values);
    setNotice(data.message);
  });

  return (
    <AuthLayout
      title="Reset your password"
      description="Enter your email and we will send you a link to choose a new one."
      hasPreview
      footer={
        <Link to="/login" className={linkClass}>
          Back to sign in
        </Link>
      }
    >
      {notice ? (
        <Alert tone="success">{notice}.</Alert>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          {error && <Alert>{error.message}</Alert>}
          <InputField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
            error={fieldError('email')}
          />
          <Button type="submit" pending={pending} className="w-full">
            Send reset link
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
