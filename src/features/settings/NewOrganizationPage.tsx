import { useNavigate } from 'react-router-dom';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Field';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { useSubmit } from '../../hooks/useSubmit';
import { updateSession } from '../auth/session';

export function Component() {
  const navigate = useNavigate();
  const { onSubmit, pending, error, fieldError } = useSubmit(async (values) => {
    await updateSession('post', '/organizations', values);
    navigate('/');
  });
  return (
    <>
      <PageHeader title="New organization" />
      <Panel>
      <form onSubmit={onSubmit} className="max-w-sm space-y-4">
        {error && <Alert>{error.message}</Alert>}
        <InputField
          label="Organization name"
          name="name"
          required
          hint="You will be its admin."
          error={fieldError('name')}
        />
        <Button type="submit" pending={pending}>
          Create organization
        </Button>
      </form>
      </Panel>
    </>
  );
}
