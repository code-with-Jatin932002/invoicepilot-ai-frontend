import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { InputField, SelectField, TextareaField } from '../../components/ui/Field';
import { Panel } from '../../components/ui/Panel';
import { Skeleton } from '../../components/ui/Skeleton';
import { ErrorState } from '../../components/ui/States';
import { useSubmit } from '../../hooks/useSubmit';
import { CURRENCIES } from '../../lib/currencies';
import { toDateInput } from '../../lib/format';
import { useSession } from '../auth/hooks';
import { useVendorOptionsQuery, type Vendor } from '../vendors/api';
import { VendorDialog } from '../vendors/VendorDialog';
import { orderMoney, useSavePurchaseOrderMutation, type PurchaseOrderDetail, type PurchaseOrderInput } from './api';

const ITEM_FIELDS = ['description', 'quantity', 'unit', 'unitPrice', 'taxRate'] as const;
type ItemField = (typeof ITEM_FIELDS)[number];
type ItemRow = { key: string } & Record<ItemField, string>;

const newItem = (): ItemRow => ({
  key: crypto.randomUUID(),
  description: '',
  quantity: '1',
  unit: '',
  unitPrice: '',
  taxRate: '',
});
const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/** Shown while typing only. The backend calculates the stored amounts exactly. */
function estimate(items: ItemRow[]) {
  let subtotal = 0;
  let tax = 0;
  for (const item of items) {
    const net = round((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0));
    subtotal += net;
    tax += round((net * (Number(item.taxRate) || 0)) / 100);
  }
  return { subtotal, tax, total: subtotal + tax };
}

interface Props {
  /** Without an order, a new one is created. */
  order?: PurchaseOrderDetail;
  submitLabel: string;
  onSaved: (order: PurchaseOrderDetail) => void;
  onCancel: () => void;
}

export function PurchaseOrderForm({ order, submitLabel, onSaved, onCancel }: Props) {
  const { activeOrganization } = useSession();
  const vendors = useVendorOptionsQuery();
  const [vendorId, setVendorId] = useState(order?.vendor?.id ?? '');
  const [addedVendor, setAddedVendor] = useState<Vendor | null>(null);
  const [isAddingVendor, setIsAddingVendor] = useState(false);
  const [currency, setCurrency] = useState(order ? (order.currency ?? '') : 'INR');
  const [items, setItems] = useState<ItemRow[]>(() =>
    order?.items.length
      ? order.items.map((item) => ({
          key: item.id,
          description: item.description ?? '',
          quantity: item.quantity ?? '',
          unit: item.unit ?? '',
          unitPrice: item.unitPrice ?? '',
          taxRate: item.taxRate ?? '',
        }))
      : [newItem()],
  );
  const [save] = useSavePurchaseOrderMutation();

  const { onSubmit, pending, error, fieldError } = useSubmit(async (values) => {
    const value = (name: string) => values[name]?.trim() || null;
    const data: PurchaseOrderInput = {
      poNumber: value('poNumber'),
      vendorId: vendorId || null,
      buyerName: value('buyerName'),
      orderDate: value('orderDate'),
      expectedDate: value('expectedDate'),
      currency: currency || null,
      deliveryAddress: value('deliveryAddress'),
      terms: value('terms'),
      notes: value('notes'),
      items: items.map(
        (item) =>
          Object.fromEntries(ITEM_FIELDS.map((name) => [name, item[name].trim() || null])) as PurchaseOrderInput['items'][number],
      ),
    };
    onSaved(await save({ id: order?.id, data }).unwrap());
  });

  if (vendors.error) return <ErrorState error={vendors.error} onRetry={vendors.refetch} />;
  if (!vendors.data) return <Skeleton className="h-96" />;

  const known = new Map(vendors.data.map((v) => [v.id, v.name]));
  // The current vendor can be inactive, and a new one may not be in the list yet.
  for (const vendor of [order?.vendor, addedVendor]) if (vendor) known.set(vendor.id, vendor.name);

  const totals = estimate(items);
  const itemField = (row: ItemRow, index: number, name: ItemField, label: string) => (
    <InputField
      label={label}
      inputMode={name === 'description' || name === 'unit' ? undefined : 'decimal'}
      value={row[name]}
      onChange={(e) =>
        setItems((current) => current.map((i) => (i.key === row.key ? { ...i, [name]: e.target.value } : i)))
      }
      error={fieldError(`items.${index}.${name}`)}
    />
  );
  const currencies = [...new Set([...CURRENCIES, ...(order?.currency ? [order.currency] : [])])];

  return (
    <>
      <form onSubmit={onSubmit} className="space-y-6">
        {error && <Alert>{error.message}</Alert>}
        <Panel title="Order">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <SelectField
                label="Vendor"
                value={vendorId}
                onChange={(e) => setVendorId(e.target.value)}
                error={fieldError('vendorId')}
                options={[
                  { value: '', label: 'Choose a vendor' },
                  ...[...known].map(([value, label]) => ({ value, label })),
                ]}
              />
              <Button variant="ghost" size="sm" className="mt-1.5" onClick={() => setIsAddingVendor(true)}>
                <Plus size={16} aria-hidden />
                {order?.review?.suggestedVendor && !vendorId ? 'Add the vendor from the document' : 'Add a new vendor'}
              </Button>
            </div>
            <InputField
              label="PO number"
              name="poNumber"
              maxLength={100}
              defaultValue={order?.poNumber ?? ''}
              hint="Leave empty to get the next number."
              error={fieldError('poNumber')}
            />
            <SelectField
              label="Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              error={fieldError('currency')}
              options={[
                ...(currency ? [] : [{ value: '', label: 'Choose a currency' }]),
                ...currencies.map((c) => ({ value: c, label: c })),
              ]}
            />
            <InputField
              label="Order date"
              name="orderDate"
              type="date"
              defaultValue={order ? (order.orderDate ?? '') : toDateInput(new Date())}
              error={fieldError('orderDate')}
            />
            <InputField
              label="Expected delivery"
              name="expectedDate"
              type="date"
              defaultValue={order?.expectedDate ?? ''}
              error={fieldError('expectedDate')}
            />
            <InputField
              label="Buyer"
              name="buyerName"
              maxLength={200}
              defaultValue={order ? (order.buyerName ?? '') : activeOrganization?.name}
              error={fieldError('buyerName')}
            />
            <div className="sm:col-span-2">
              <TextareaField
                label="Delivery address"
                name="deliveryAddress"
                maxLength={1000}
                defaultValue={order?.deliveryAddress ?? ''}
                error={fieldError('deliveryAddress')}
              />
            </div>
          </div>
        </Panel>
        <Panel title="Line items">
          {fieldError('items') && <Alert>{fieldError('items')}</Alert>}
          <ul className="divide-y divide-line">
            {items.map((row, index) => (
              <li key={row.key} className="grid grid-cols-2 items-start gap-3 py-5 first:pt-0 sm:grid-cols-4">
                <div className="col-span-full flex items-start gap-2">
                  <div className="flex-1">{itemField(row, index, 'description', `Item ${index + 1}`)}</div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="mt-[1.625rem]"
                    aria-label={`Remove item ${index + 1}`}
                    disabled={items.length === 1}
                    onClick={() => setItems((current) => current.filter(({ key }) => key !== row.key))}
                  >
                    <X size={16} aria-hidden />
                  </Button>
                </div>
                {itemField(row, index, 'quantity', 'Quantity')}
                {itemField(row, index, 'unit', 'Unit')}
                {itemField(row, index, 'unitPrice', 'Unit price')}
                {itemField(row, index, 'taxRate', 'Tax %')}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <Button variant="secondary" onClick={() => setItems((current) => [...current, newItem()])}>
              <Plus size={16} aria-hidden />
              Add item
            </Button>
            <dl className="grid grid-cols-[auto_auto] gap-x-6 gap-y-1 text-right text-sm tabular-nums">
              {(
                [
                  ['Subtotal', totals.subtotal],
                  ['Tax', totals.tax],
                  ['Grand total', totals.total],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-muted">{label}</dt>
                  <dd className={label === 'Grand total' ? 'text-base font-semibold text-ink' : 'text-ink'}>
                    {orderMoney(value.toFixed(2), currency || null)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </Panel>
        <Panel title="Terms">
          <div className="space-y-4">
            <TextareaField
              label="Terms and conditions"
              name="terms"
              maxLength={5000}
              defaultValue={order?.terms ?? ''}
              error={fieldError('terms')}
            />
            <TextareaField
              label="Notes"
              name="notes"
              maxLength={2000}
              defaultValue={order?.notes ?? ''}
              error={fieldError('notes')}
            />
          </div>
        </Panel>
        <div className="sticky bottom-0 z-10 flex gap-2 border-t border-line bg-canvas py-4">
          <Button type="submit" pending={pending}>
            {submitLabel}
          </Button>
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </form>
      {/* Outside the form above, because forms cannot be nested. */}
      {isAddingVendor && (
        <VendorDialog
          initial={vendorId ? undefined : (order?.review?.suggestedVendor ?? undefined)}
          onSaved={(vendor) => {
            setAddedVendor(vendor);
            setVendorId(vendor.id);
          }}
          onClose={() => setIsAddingVendor(false)}
        />
      )}
    </>
  );
}
