import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { CheckboxField } from '../../components/ui/Field';
import { Panel } from '../../components/ui/Panel';
import { QueryView } from '../../components/ui/States';
import { Timeline } from '../../components/ui/Timeline';
import { useSubmit } from '../../hooks/useSubmit';
import { useToast } from '../../hooks/useToast';
import { useGetApprovalSettingsQuery, useSaveApprovalSettingsMutation, type ApprovalSettings, type ApprovalSettingsState } from './api';

const CHANGES: Record<keyof ApprovalSettings, [string, string]> = {
  allowSelfApproval: ['Approving own invoices allowed', 'Approving own invoices forbidden'],
  requireOrder: ['Purchase order required', 'Purchase order no longer required'],
};

function SettingsForm({ settings }: { settings: ApprovalSettingsState }) {
  const [save] = useSaveApprovalSettingsMutation();
  const toast = useToast();
  const { onSubmit, pending, error } = useSubmit(async (values) => {
    await save({ allowSelfApproval: 'allowSelfApproval' in values, requireOrder: 'requireOrder' in values }).unwrap();
    toast('Approval rules saved');
  });
  return (
    <div className="max-w-xl space-y-6">
      <form onSubmit={onSubmit} className="space-y-5">
        {error && <Alert>{error.message}</Alert>}
        <CheckboxField
          name="requireOrder"
          label="Every invoice needs a purchase order"
          hint="If off, invoices that state no order number can be submitted with a warning."
          defaultChecked={settings.requireOrder}
        />
        <CheckboxField
          name="allowSelfApproval"
          label="People may approve their own invoices"
          hint="If off, somebody other than the uploader and the submitter has to approve."
          defaultChecked={settings.allowSelfApproval}
        />
        <Button type="submit" pending={pending}>
          Save approval rules
        </Button>
      </form>
      {settings.history.length > 0 && (
        <div className="border-t border-line pt-4">
          <h3 className="mb-3 text-sm font-medium text-ink">Latest changes</h3>
          <Timeline
            entries={settings.history.map(({ changes, ...entry }) => ({
              ...entry,
              text: changes.map(({ field, to }) => CHANGES[field][to ? 0 : 1]).join(', '),
            }))}
          />
        </div>
      )}
    </div>
  );
}

export function ApprovalSettingsPanel() {
  const query = useGetApprovalSettingsQuery();
  return (
    <Panel title="Approval rules">
      <QueryView query={query}>{(settings) => <SettingsForm settings={settings} />}</QueryView>
    </Panel>
  );
}
