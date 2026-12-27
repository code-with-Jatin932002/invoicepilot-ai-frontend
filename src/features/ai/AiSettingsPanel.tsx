import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { CheckboxField, InputField } from '../../components/ui/Field';
import { Panel } from '../../components/ui/Panel';
import { QueryView } from '../../components/ui/States';
import { useSubmit } from '../../hooks/useSubmit';
import { useToast } from '../../hooks/useToast';
import { formatDate, formatNumber } from '../../lib/format';
import { useGetAiSettingsQuery, useGetAiUsageQuery, useSaveAiSettingsMutation, type AiSettings, type AiUsage } from './api';

const FEATURES: Record<string, string> = {
  INVOICE_SUMMARY: 'Invoice summaries',
  ORDER_SUMMARY: 'Purchase order summaries',
  CATEGORIZATION: 'Expense categories',
  DISCREPANCY_EXPLANATION: 'Explanations of differences',
  INSIGHTS: 'Insights',
  ASSISTANT: 'Assistant',
  ITEM_PAIRING: 'Item pairing *',
  DOCUMENT_READING: 'Document reading *',
};
const FAILURES: Record<string, string> = {
  INVALID_RESPONSE: 'Answer did not pass the checks',
  RATE_LIMITED: 'AI service at its limit',
  UNAVAILABLE: 'AI service not reachable',
  TIMEOUT: 'No answer in time',
  NOT_CONFIGURED: 'Key or model not accepted',
  TOO_LONG: 'Too much text',
};

function SettingsForm({ settings }: { settings: AiSettings }) {
  const [save] = useSaveAiSettingsMutation();
  const toast = useToast();
  const { onSubmit, pending, error, fieldError } = useSubmit(async (values) => {
    await save({
      isEnabled: 'isEnabled' in values,
      autoCategorize: 'autoCategorize' in values,
      dailyRequests: values.dailyRequests,
      monthlyTokens: values.monthlyTokens,
    }).unwrap();
    toast('AI settings saved');
  });
  return (
    <form onSubmit={onSubmit} className="max-w-xl space-y-5">
      {error && <Alert>{error.message}</Alert>}
      {!settings.isConfigured && <Alert>The server has no key for the AI service, so the assistant is off.</Alert>}
      <CheckboxField
        name="isEnabled"
        label="Use the AI assistant"
        hint="Also summaries, explanations, categories and insights. Reading documents is not affected."
        defaultChecked={settings.isEnabled}
      />
      <CheckboxField
        name="autoCategorize"
        label="Suggest categories automatically"
        hint="As soon as an invoice has been read. Uses one request per invoice."
        defaultChecked={settings.autoCategorize}
      />
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <InputField
          label="Requests in 24 hours"
          name="dailyRequests"
          inputMode="numeric"
          defaultValue={settings.dailyRequests}
          error={fieldError('dailyRequests')}
        />
        <InputField
          label="Tokens per month"
          name="monthlyTokens"
          inputMode="numeric"
          defaultValue={settings.monthlyTokens}
          hint="A question uses about 2,000."
          error={fieldError('monthlyTokens')}
        />
      </div>
      <Button type="submit" pending={pending}>
        Save AI settings
      </Button>
    </form>
  );
}

function Meter({ label, used, limit }: { label: string; used: number; limit: number }) {
  const isFull = used >= limit;
  return (
    <div className="text-sm">
      <div className="flex justify-between gap-4">
        <span className="text-muted">{label}</span>
        <span className="text-ink tabular-nums">
          {formatNumber(used)} of {formatNumber(limit)}
        </span>
      </div>
      <div aria-hidden className="mt-1.5 h-2 overflow-hidden rounded bg-subtle">
        <div className={`h-full ${isFull ? 'bg-negative' : 'bg-chart'}`} style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} />
      </div>
      {isFull && <p className="mt-1 text-negative">The limit is reached.</p>}
    </div>
  );
}

function Usage({ usage }: { usage: AiUsage }) {
  const rows = usage.features.map((f) => ({ ...f, id: f.feature }));
  return (
    <>
      <div className="grid gap-x-8 gap-y-4 px-5 pt-2 pb-5 sm:grid-cols-2">
        <Meter label="Requests in the last 24 hours" used={usage.requestsToday} limit={usage.dailyRequests} />
        <Meter label="Tokens this month" used={usage.tokensThisMonth} limit={usage.monthlyTokens} />
      </div>
      {rows.length > 0 && (
        <DataTable
          caption="AI usage by feature"
          rows={rows}
          columns={[
            { header: 'Feature', cell: (f) => FEATURES[f.feature] ?? f.feature },
            { header: 'Requests', align: 'right', cell: (f) => formatNumber(f.requests) },
            { header: 'Failed', align: 'right', cell: (f) => formatNumber(f.failed) },
            { header: 'Tokens', align: 'right', cell: (f) => formatNumber(f.tokens) },
          ]}
        />
      )}
      <div className="space-y-1 border-t border-line px-5 py-4 text-sm text-muted">
        <p>
          Since {formatDate(usage.since.slice(0, 10))}. Limits do not apply to features marked with *.
        </p>
        {usage.failures.length > 0 && (
          <p>
            Reasons for failed requests: {usage.failures.map((f) => `${FAILURES[f.code] ?? 'Other error'} (${f.count})`).join(', ')}
          </p>
        )}
      </div>
    </>
  );
}

export function AiSettingsPanels() {
  const settings = useGetAiSettingsQuery();
  const usage = useGetAiUsageQuery();
  return (
    <>
      <Panel title="AI assistant">
        <QueryView query={settings}>{(data) => <SettingsForm settings={data} />}</QueryView>
      </Panel>
      <Panel title="AI usage" flush>
        <QueryView query={usage}>{(data) => <Usage usage={data} />}</QueryView>
      </Panel>
    </>
  );
}
