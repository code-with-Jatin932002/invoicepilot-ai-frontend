import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { InputField, SelectField } from '../../components/ui/Field';
import { Panel } from '../../components/ui/Panel';
import { QueryView } from '../../components/ui/States';
import { useSubmit } from '../../hooks/useSubmit';
import { useToast } from '../../hooks/useToast';
import { CURRENCIES } from '../../lib/currencies';
import { useGetMatchingSettingsQuery, useSaveMatchingSettingsMutation, type MatchingSettings } from './api';

function SettingsForm({ settings }: { settings: MatchingSettings }) {
  const [amounts, setAmounts] = useState(() => settings.amounts.map((a) => ({ ...a, key: crypto.randomUUID() })));
  const [save] = useSaveMatchingSettingsMutation();
  const toast = useToast();
  const { onSubmit, pending, error, fieldError } = useSubmit(async (values) => {
    const percent = (name: string) => values[name]?.trim() || '0';
    await save({
      quantityPercent: percent('quantityPercent'),
      pricePercent: percent('pricePercent'),
      amountPercent: percent('amountPercent'),
      amounts: amounts.map(({ currency, amount }) => ({ currency, amount: amount.trim() })),
    }).unwrap();
    toast('Limits saved');
  });
  const change = (key: string, value: Partial<{ currency: string; amount: string }>) =>
    setAmounts((current) => current.map((a) => (a.key === key ? { ...a, ...value } : a)));
  const free = CURRENCIES.find((c) => amounts.every((a) => a.currency !== c));

  return (
    <form onSubmit={onSubmit} className="max-w-xl space-y-5">
      {error && <Alert>{error.message}</Alert>}
      <div className="grid items-start gap-4 sm:grid-cols-3">
        {(
          [
            ['quantityPercent', 'Quantity %'],
            ['pricePercent', 'Unit price %'],
            ['amountPercent', 'Amounts %'],
          ] as const
        ).map(([name, label]) => (
          <InputField key={name} label={label} name={name} inputMode="decimal" defaultValue={settings[name]} error={fieldError(name)} />
        ))}
      </div>
      <fieldset className="space-y-3">
        <legend className="text-sm font-medium text-ink">Fixed amount per currency</legend>
        <p className="text-sm text-muted">
          For rounding of subtotal, tax and total. If a percentage allows more, the percentage counts. Other currencies
          only allow rounding of 5 of their smallest units.
        </p>
        {amounts.map((row, index) => (
          <div key={row.key} className="flex items-start gap-2">
            <div className="w-28">
              <SelectField
                label={`Currency ${index + 1}`}
                hideLabel
                value={row.currency}
                onChange={(e) => change(row.key, { currency: e.target.value })}
                options={[...new Set([...CURRENCIES, row.currency])].map((c) => ({ value: c, label: c }))}
                error={fieldError(`amounts.${index}.currency`)}
              />
            </div>
            <div className="w-36">
              <InputField
                label={`Amount ${index + 1}`}
                hideLabel
                inputMode="decimal"
                value={row.amount}
                onChange={(e) => change(row.key, { amount: e.target.value })}
                error={fieldError(`amounts.${index}.amount`)}
              />
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remove ${row.currency}`}
              onClick={() => setAmounts((current) => current.filter((a) => a.key !== row.key))}
            >
              <X size={16} aria-hidden />
            </Button>
          </div>
        ))}
        {free && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setAmounts((current) => [...current, { currency: free, amount: '', key: crypto.randomUUID() }])}
          >
            <Plus size={16} aria-hidden />
            Add currency
          </Button>
        )}
      </fieldset>
      <Button type="submit" pending={pending}>
        Save limits
      </Button>
    </form>
  );
}

export function MatchingSettingsPanel() {
  const query = useGetMatchingSettingsQuery();
  return (
    <Panel
      title="Limits for matching"
      description="Differences between an invoice and its purchase order up to these limits are accepted."
    >
      <QueryView query={query}>{(settings) => <SettingsForm settings={settings} />}</QueryView>
    </Panel>
  );
}
