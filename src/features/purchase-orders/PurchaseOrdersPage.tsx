import { Plus, Upload } from 'lucide-react';
import { ButtonLink } from '../../components/ui/Button';
import { DataTable, type Column } from '../../components/ui/DataTable';
import { InputField, SelectField } from '../../components/ui/Field';
import { FilterBar } from '../../components/ui/FilterBar';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { Panel } from '../../components/ui/Panel';
import { EmptyState, QueryView } from '../../components/ui/States';
import { useListParams } from '../../hooks/useListParams';
import { formatDate } from '../../lib/format';
import { useCan } from '../auth/hooks';
import { useVendorOptionsQuery } from '../vendors/api';
import { orderMoney, orderName, PO_STATUS, purchaseOrdersApi, useListPurchaseOrdersQuery, type PurchaseOrder } from './api';
import { OrderStatusBadge } from './OrderStatusBadge';

const columns: Column<PurchaseOrder>[] = [
  { header: 'Order', cell: orderName },
  { header: 'Vendor', cell: (p) => p.vendor?.name ?? 'Not set' },
  { header: 'Ordered', cell: (p) => formatDate(p.orderDate) },
  { header: 'Expected', cell: (p) => formatDate(p.expectedDate) },
  { header: 'Status', cell: (p) => <OrderStatusBadge order={p} /> },
  { header: 'Invoiced', align: 'right', cell: (p) => orderMoney(p.invoicedTotal, p.currency) },
  { header: 'Total', align: 'right', cell: (p) => orderMoney(p.total, p.currency) },
];

export function Component() {
  const list = useListParams();
  const { data: known } = purchaseOrdersApi.endpoints.listPurchaseOrders.useQueryState(list.query);
  const isReading = known?.items.some((order) => order.isReading);
  const query = useListPurchaseOrdersQuery(list.query, { pollingInterval: isReading ? 4000 : 0 });
  const { data: vendors = [] } = useVendorOptionsQuery();
  const can = useCan();
  const create = can('purchase-order:create') && (
    <div className="flex flex-wrap gap-2">
      <ButtonLink to="/purchase-orders/upload" variant="secondary">
        <Upload size={16} aria-hidden />
        Upload
      </ButtonLink>
      <ButtonLink to="/purchase-orders/new">
        <Plus size={16} aria-hidden />
        New purchase order
      </ButtonLink>
    </div>
  );

  return (
    <>
      <PageHeader title="Purchase orders" actions={create} />
      <FilterBar
        list={list}
        searchLabel="Search number, vendor or file"
        statusOptions={Object.entries(PO_STATUS).map(([value, { label }]) => ({ value, label }))}
      >
        <div className="w-48">
          <SelectField
            label="Vendor"
            hideLabel
            value={list.get('vendorId')}
            onChange={(e) => list.set('vendorId', e.target.value)}
            options={[{ value: '', label: 'All vendors' }, ...vendors.map((v) => ({ value: v.id, label: v.name }))]}
          />
        </div>
        {(['orderedFrom', 'orderedTo'] as const).map((name) => (
          <label key={name} className="flex items-center gap-2 text-sm text-muted">
            {name === 'orderedFrom' ? 'Ordered from' : 'to'}
            <div className="w-40">
              <InputField
                label={name === 'orderedFrom' ? 'Ordered from' : 'Ordered to'}
                hideLabel
                type="date"
                value={list.get(name)}
                onChange={(e) => list.set(name, e.target.value)}
              />
            </div>
          </label>
        ))}
      </FilterBar>
      <Panel flush>
        <QueryView query={query}>
          {({ items, total, pageSize }) =>
            items.length === 0 ? (
              <EmptyState
                title={list.isFiltered ? 'No purchase orders match these filters' : 'No purchase orders yet'}
                action={!list.isFiltered && create}
              >
                {!list.isFiltered && 'Create an order or upload one you already have.'}
              </EmptyState>
            ) : (
              <>
                <DataTable
                  caption="Purchase orders"
                  rows={items}
                  columns={columns}
                  rowLink={(p) => `/purchase-orders/${p.id}`}
                />
                <Pagination page={list.page} pageSize={pageSize} total={total} onChange={list.setPage} />
              </>
            )
          }
        </QueryView>
      </Panel>
    </>
  );
}
