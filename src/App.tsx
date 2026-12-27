import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from './app/router';
import { useAppSelector } from './app/store';
import { AuthLayout } from './components/layout/AuthLayout';
import { Button } from './components/ui/Button';
import { Toaster } from './components/ui/Toaster';
import { restoreSession } from './features/auth/session';

export default function App() {
  const status = useAppSelector((state) => state.auth.status);

  useEffect(() => {
    void restoreSession();
  }, []);

  if (status === 'loading') return <p className="p-8 text-sm text-muted">Loading…</p>;
  if (status === 'unreachable') {
    return (
      <AuthLayout title="The server could not be reached">
        <Button onClick={() => void restoreSession()}>Try again</Button>
      </AuthLayout>
    );
  }
  return (
    <>
      <RouterProvider router={router} />
      <Toaster />
    </>
  );
}
