import { Download, PackageCheck, Pencil, ScanText, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ActionDialog } from '../../components/ui/ActionDialog';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { DetailList } from '../../components/ui/DetailList';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { QueryView } from '../../components/ui/States';
import { Timeline } from '../../components/ui/Timeline';
import { useToast } from '../../hooks/useToast';
import { api } from '../../lib/api';
import { formatDate, formatNumber } from '../../lib/format';
import { saveBlob } from '../../lib/saveBlob';
import { AiTextPanel } from '../ai/AiTextPanel';
import { useCan } from '../auth/hooks';
import { DocumentPanel } from '../documents/DocumentPanel';
import { ExtractionPanel } from '../documents/ExtractionPanel';
import { ReadingNotice } from '../documents/ReadingNotice';
import { ReviewPanel } from '../documents/ReviewPanel';
import { InvoiceTable } from '../invoices/InvoiceTable';
import {
  orderFieldLabel,
  orderMoney,
  orderName,
  orderUnitPrice,
  purchaseOrdersApi,
  READING_FIELDS,
  useDeletePurchaseOrderMutation,
  useExtractPurchaseOrderMutation,
  useGetPurchaseOrderQuery,
  type PurchaseOrderDetail,
} from './api';
import { OrderStatusBadge } from './OrderStatusBadge';
import { PurchaseOrderForm } from './PurchaseOrderForm';
import { ReceiveDialog } from './ReceiveDialog';
import { StatusActions } from './StatusActions';

const back = { to: '/purchase-orders', label: 'Purchase orders' };
const notSet = <span className="text-muted">Not set</span>;

function OrderFacts({ order }: { order: PurchaseOrderDetail }) {
  const money = (value: string | null) => (value === null ? notSet : orderMoney(value, order.currency));
  const long = (value: string | null) => (value ? <span className="whitespace-pre-line">{value}</span> : notSet);
  const { vendor } = order;
  const isPlaced = !['DRAFT', 'SUBMITTED', 'CANCELLED'].includes(order.status);
  return (
    <>
      <Panel title="Order">
        <DetailList
          items={[
            ['PO number', order.poNumber ?? notSet],
            ['Currency', order.currency ?? notSet],
            ['Order date', formatDate(order.orderDate)],
            ['Expected delivery', formatDate(order.expectedDate)],
            ['Buyer', order.buyerName ?? notSet],
            ['Delivery address', long(order.deliveryAddress)],
          ]}
        />
      </Panel>
      <Panel title="Vendor">
        {vendor ? (
          <DetailList
            items={[
              ['Name', vendor.name],
              ['Address', long(vendor.address)],
              ['Tax ID', vendor.taxId ?? notSet],
              ['Email', vendor.email ?? notSet],
              ['Phone', vendor.phone ?? notSet],
            ]}
          />
        ) : (
          <p className="text-sm text-muted">No vendor chosen yet.</p>
        )}
      </Panel>
      <Panel title="Line items" flush>
        {order.items.length ? (
          <div className="overflow-x-auto">
            <DataTable
              caption="Line items"
              rows={order.items}
              columns={[
                { header: 'Item', cell: (i) => i.description ?? 'No description' },
                {
                  header: 'Quantity',
                  align: 'right',
                  cell: (i) => (i.quantity ? `${formatNumber(i.quantity)} ${i.unit ?? ''}` : notSet),
                },
                ...(isPlaced
                  ? [
                      {
                        header: 'Received',
                        align: 'right' as const,
                        cell: (i: PurchaseOrderDetail['items'][number]) => formatNumber(i.receivedQuantity),
                      },
                    ]
                  : []),
                { header: 'Unit price', align: 'right', cell: (i) => (i.unitPrice === null ? notSet : orderUnitPrice(i.unitPrice, order.currency)) },
                { header: 'Tax %', align: 'right', cell: (i) => (i.taxRate ? formatNumber(i.taxRate) : '0') },
                { header: 'Total', align: 'right', cell: (i) => money(i.total) },
              ]}
            />
          </div>
        ) : (
          <p className="px-5 text-sm text-muted">No line items yet.</p>
        )}
        <dl className="space-y-1.5 border-t border-line p-5 text-sm tabular-nums">
          {(
            [
              ['Subtotal', order.subtotal],
              ['Tax', order.taxAmount],
              ['Grand total', order.total],
              ...(isPlaced ? [['Invoiced so far', order.invoicedTotal] as const] : []),
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="text-muted">{label}</dt>
              <dd className={label === 'Grand total' ? 'font-semibold text-ink' : 'text-ink'}>{money(value)}</dd>
            </div>
          ))}
        </dl>
      </Panel>
      {isPlaced && (
        <Panel title="Invoices" flush>
          {order.invoices.length ? (
            <div className="overflow-x-auto">
              <InvoiceTable invoices={order.invoices} caption="Invoices for this order" />
            </div>
          ) : (
            <p className="px-5 pb-5 text-sm text-muted">No invoice is linked yet. Open an invoice to link it to this order.</p>
          )}
        </Panel>
      )}
      {(order.terms || order.notes) && (
        <Panel title="Terms">
          <DetailList
            items={[
              ['Terms and conditions', long(order.terms)],
              ['Notes', long(order.notes)],
            ]}
          />
        </Panel>
      )}
    </>
  );
}

function Order({ order }: { order: PurchaseOrderDetail }) {
  const can = useCan();
  const toast = useToast();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'view' | 'edit' | 'delete' | 'extract' | 'receive'>('view');
  const [isMakingPdf, setIsMakingPdf] = useState(false);
  const [deleteOrder] = useDeletePurchaseOrderMutation();
  const [extractOrder] = useExtractPurchaseOrderMutation();
  const canWrite = can('purchase-order:create');
  const isEditing = mode === 'edit' && order.isEditable;
  const hasDocument = order.documents.length > 0;
  const recordUrl = `/purchase-orders/${order.id}`;
  const close = () => setMode('view');

  const downloadPdf = () => {
    setIsMakingPdf(true);
    api
      .get<Blob>(`${recordUrl}/pdf`, { responseType: 'blob' })
      .then(({ data }) => saveBlob(data, `${(order.poNumber ?? 'purchase-order').replace(/[\\/:*?"<>|]/g, '-')}.pdf`))
      .catch(() => toast('The PDF could not be made', 'error'))
      .finally(() => setIsMakingPdf(false));
  };

  const main = isEditing ? (
    <PurchaseOrderForm
      order={order}
      submitLabel="Save order"
      onSaved={() => {
        toast('Order saved');
        close();
      }}
      onCancel={close}
    />
  ) : (
    <>
      {order.isReading && <ReadingNotice />}
      {order.status === 'DRAFT' && order.extractions[0]?.error && <Alert>{order.extractions[0].error}</Alert>}
      {hasDocument && order.review && <ReviewPanel review={order.review} fieldLabel={orderFieldLabel} />}
      {!order.isReading && (
        <AiTextPanel
          title="Summary"
          path={`purchase-orders/${order.id}/summary`}
          invitation="Get the main points of this order in a few sentences."
        />
      )}
      {!order.isReading && <OrderFacts order={order} />}
      <ExtractionPanel recordUrl={recordUrl} runs={order.extractions} fields={READING_FIELDS} />
      <Panel title="History">
        <Timeline
          entries={order.history.map(({ description, note, changedFields, ...entry }) => ({
            ...entry,
            text: [description, changedFields.map(orderFieldLabel).join(', '), note].filter(Boolean).join(': '),
          }))}
        />
      </Panel>
    </>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={orderName(order)}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge order={order} />
            {order.vendor?.name}
          </span>
        }
        back={back}
        actions={
          !isEditing && (
            <>
              {order.isDeletable && can('purchase-order:manage') && (
                <Button variant="danger" onClick={() => setMode('delete')}>
                  <Trash2 size={16} aria-hidden />
                  Delete
                </Button>
              )}
              {!order.isReading && (
                <Button variant="secondary" pending={isMakingPdf} onClick={downloadPdf}>
                  <Download size={16} aria-hidden />
                  PDF
                </Button>
              )}
              {order.isExtractable && canWrite && (
                <Button variant="secondary" onClick={() => setMode('extract')}>
                  <ScanText size={16} aria-hidden />
                  {order.extractions.length ? 'Read again' : 'Read with AI'}
                </Button>
              )}
              {order.isEditable && canWrite && (
                <Button variant="secondary" onClick={() => setMode('edit')}>
                  <Pencil size={16} aria-hidden />
                  Edit
                </Button>
              )}
              <StatusActions order={order} />
              {order.isReceivable && canWrite && (
                <Button onClick={() => setMode('receive')}>
                  <PackageCheck size={16} aria-hidden />
                  Record delivery
                </Button>
              )}
            </>
          )
        }
      />
      {hasDocument ? (
        // The document stays visible beside the form, so details can be copied from it.
        <div className="grid items-start gap-6 xl:grid-cols-2">
          <div className="min-w-0 space-y-6">{main}</div>
          <div className="min-w-0 xl:sticky xl:top-20">
            <DocumentPanel recordUrl={recordUrl} documents={order.documents} />
          </div>
        </div>
      ) : (
        <div className="space-y-6">{main}</div>
      )}

      {mode === 'receive' && <ReceiveDialog order={order} onClose={close} />}
      {mode === 'extract' && (
        <ActionDialog
          title="Read the document with AI"
          confirmLabel="Read document"
          onClose={close}
          onConfirm={() => extractOrder(order.id).unwrap()}
        >
          <p>The AI reads the document and replaces the current details, including corrections made by hand.</p>
        </ActionDialog>
      )}
      {mode === 'delete' && (
        <ActionDialog
          title="Delete draft"
          confirmLabel="Delete draft"
          onClose={close}
          onConfirm={async () => {
            await deleteOrder(order.id).unwrap();
            toast('Draft deleted');
            navigate('/purchase-orders', { replace: true });
          }}
        >
          <p>{orderName(order)} will be deleted permanently{hasDocument && ', together with its file'}.</p>
        </ActionDialog>
      )}
    </div>
  );
}

export function Component() {
  const { id = '' } = useParams();
  const { data: known } = purchaseOrdersApi.endpoints.getPurchaseOrder.useQueryState(id);
  const { currentData, ...query } = useGetPurchaseOrderQuery(id, { pollingInterval: known?.isReading ? 2000 : 0 });
  return (
    <>
      {!currentData && <PageHeader title="Purchase order" back={back} />}
      <QueryView query={{ ...query, data: currentData }}>{(order) => <Order key={id} order={order} />}</QueryView>
    </>
  );
}
