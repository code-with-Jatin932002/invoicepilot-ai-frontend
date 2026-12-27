import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { InputField, SelectField, TextareaField } from '../../components/ui/Field';
import { Panel } from '../../components/ui/Panel';
import { useSubmit } from '../../hooks/useSubmit';
import { useToast } from '../../hooks/useToast';
import { CURRENCIES } from '../../lib/currencies';
import { useUpdateInvoiceMutation, type InvoiceDetail, type InvoiceInput, type InvoiceItem } from './api';
import { INVOICE_FIELDS, SECTIONS } from './fields';

type ItemRow = { key: string } & Record<keyof InvoiceItem, string>;

const ITEM_FIELDS: { name: keyof InvoiceItem; label: string; className: string; isText?: boolean }[] = [
  { name: 'description', label: 'Description', className: 'col-span-6', isText: true },
  { name: 'quantity', label: 'Quantity', className: 'col-span-2' },
  { name: 'unit', label: 'Unit', className: 'col-span-2', isText: true },
  { name: 'unitPrice', label: 'Unit price', className: 'col-span-2' },
  { name: 'taxRate', label: 'Tax %', className: 'col-span-2' },
  { name: 'taxAmount', label: 'Tax amount', className: 'col-span-2' },
  { name: 'total', label: 'Line total', className: 'col-span-2' },
];
const ITEM_NAMES = ['name', ...ITEM_FIELDS.map((f) => f.name)] as (keyof InvoiceItem)[];

const toRow = (item?: InvoiceDetail['items'][number]): ItemRow => ({
  ...(Object.fromEntries(ITEM_NAMES.map((name) => [name, item?.[name] ?? ''])) as Record<keyof InvoiceItem, string>),
  key: item?.id ?? crypto.randomUUID(),
});
const toItem = (row: ItemRow) =>
  Object.fromEntries(ITEM_NAMES.map((name) => [name, row[name].trim() || null])) as unknown as InvoiceItem;

/** Amounts are entered as printed on the invoice, so nothing is calculated or corrected here. */
export function InvoiceForm({ invoice, onClose }: { invoice: InvoiceDetail; onClose: () => void }) {
  const [items, setItems] = useState<ItemRow[]>(() => invoice.items.map(toRow));
  const [update] = useUpdateInvoiceMutation();
  const toast = useToast();

  const { onSubmit, pending, error, fieldError } = useSubmit(async (values) => {
    const details = Object.fromEntries(INVOICE_FIELDS.map(({ name }) => [name, values[name]?.trim() || null]));
    await update({ id: invoice.id, data: { ...details, items: items.map(toItem) } as InvoiceInput }).unwrap();
    toast('Invoice saved');
    onClose();
  });

  const hintFor = (field: string) =>
    invoice.review.issues
      .filter((issue) => issue.field === field)
      .map((issue) => issue.message)
      .join('. ') || undefined;

  const field = ({ name, label, kind }: (typeof INVOICE_FIELDS)[number]) => {
    const props = { name, label, defaultValue: invoice[name] ?? '', error: fieldError(name), hint: hintFor(name) };
    if (kind === 'long') return <TextareaField {...props} />;
    if (kind === 'date') return <InputField {...props} type="date" />;
    if (kind === 'money') return <InputField {...props} inputMode="decimal" />;
    if (kind === 'text') return <InputField {...props} />;
    // Keeps a currency that is not in the short list.
    const codes = [...new Set([...CURRENCIES, ...(invoice.currency ? [invoice.currency] : [])])];
    return (
      <SelectField
        {...props}
        options={[{ value: '', label: 'Not set' }, ...codes.map((code) => ({ value: code, label: code }))]}
      />
    );
  };

  const itemField = (row: ItemRow, index: number, name: keyof InvoiceItem, label: string, isText?: boolean) => (
    <InputField
      label={label}
      inputMode={isText ? undefined : 'decimal'}
      value={row[name]}
      onChange={(e) =>
        setItems((current) => current.map((i) => (i.key === row.key ? { ...i, [name]: e.target.value } : i)))
      }
      error={fieldError(`items.${index}.${name}`)}
    />
  );

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {error && <Alert>{error.message}</Alert>}
      {SECTIONS.map((section) => (
        <Panel key={section.title} title={section.title}>
          <div className="grid gap-4 sm:grid-cols-2">
            {section.fields.map((info) => (
              <div key={info.name} className={info.kind === 'long' ? 'sm:col-span-2' : ''}>
                {field(info)}
              </div>
            ))}
          </div>
        </Panel>
      ))}
      <Panel title="Line items" description={hintFor('items')}>
        <ul className="divide-y divide-line">
          {items.map((row, index) => (
            <li key={row.key} className="grid grid-cols-6 items-start gap-3 py-5 first:pt-0">
              <div className="col-span-6 flex items-start gap-2">
                <div className="flex-1">{itemField(row, index, 'name', `Item ${index + 1}`, true)}</div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="mt-[1.625rem]"
                  aria-label={`Remove item ${index + 1}`}
                  onClick={() => setItems((current) => current.filter(({ key }) => key !== row.key))}
                >
                  <X size={16} aria-hidden />
                </Button>
              </div>
              {ITEM_FIELDS.map(({ name, label, className, isText }) => (
                <div key={name} className={className}>
                  {itemField(row, index, name, label, isText)}
                </div>
              ))}
            </li>
          ))}
        </ul>
        <Button variant="secondary" onClick={() => setItems((current) => [...current, toRow()])}>
          <Plus size={16} aria-hidden />
          Add item
        </Button>
      </Panel>
      <div className="sticky bottom-0 z-10 flex gap-2 border-t border-line bg-canvas py-4">
        <Button type="submit" pending={pending}>
          Save and confirm
        </Button>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
