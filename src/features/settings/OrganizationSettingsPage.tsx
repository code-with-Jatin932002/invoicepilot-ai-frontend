import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Field';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { useSubmit } from '../../hooks/useSubmit';
import { useToast } from '../../hooks/useToast';
import { AiSettingsPanels } from '../ai/AiSettingsPanel';
import { ApprovalSettingsPanel } from '../approvals/ApprovalSettingsPanel';
import { useSession } from '../auth/hooks';
import { MatchingSettingsPanel } from '../matching/MatchingSettingsPanel';
import { updateSession } from '../auth/session';

export function Component() {
  const { activeOrganization } = useSession();
  const toast = useToast();
  const { onSubmit, pending, error, fieldError } = useSubmit(async (values) => {
    await updateSession('patch', '/organizations/current', values);
    toast('Organization saved');
  });
  return (
    <>
      <PageHeader title="Organization settings" />
      <Panel title="General">
        <form onSubmit={onSubmit} className="max-w-sm space-y-4">
          {error && <Alert>{error.message}</Alert>}
          <InputField
            label="Organization name"
            name="name"
            defaultValue={activeOrganization?.name}
            required
            hint="Shown to members and in invitation emails."
            error={fieldError('name')}
          />
          <Button type="submit" pending={pending}>
            Save changes
          </Button>
        </form>
      </Panel>
      <ApprovalSettingsPanel />
      <MatchingSettingsPanel />
      <AiSettingsPanels />
    </>
  );
}
