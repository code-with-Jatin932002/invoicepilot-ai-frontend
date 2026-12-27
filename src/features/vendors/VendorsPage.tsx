import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { DataTable, type Column } from '../../components/ui/DataTable';
import { FilterBar } from '../../components/ui/FilterBar';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { Panel } from '../../components/ui/Panel';
import { EmptyState, QueryView } from '../../components/ui/States';
import { useListParams } from '../../hooks/useListParams';
import { formatNumber } from '../../lib/format';
import { useCan } from '../auth/hooks';
import { useListVendorsQuery, type Vendor } from './api';
import { VendorDialog } from './VendorDialog';

export function Component() {
  const list = useListParams();
  const query = useListVendorsQuery(list.query);
  const canEdit = useCan()('purchase-order:create');
  const [dialog, setDialog] = useState<{ vendor?: Vendor } | null>(null);

  const add = canEdit && (
    <Button onClick={() => setDialog({})}>
      <Plus size={16} aria-hidden />
      Add vendor
    </Button>
  );
  const columns: Column<Vendor>[] = [
    { header: 'Vendor', cell: (v) => v.name },
    { header: 'Email', cell: (v) => v.email ?? 'None' },
    { header: 'Phone', cell: (v) => v.phone ?? 'None' },
    { header: 'Tax ID', cell: (v) => v.taxId ?? 'None' },
    {
      header: 'Status',
      cell: (v) => (v.status === 'ACTIVE' ? <Badge tone="positive">Active</Badge> : <Badge tone="neutral">Inactive</Badge>),
    },
    { header: 'Orders', align: 'right', cell: (v) => formatNumber(v.purchaseOrderCount) },
    ...(canEdit
      ? [
          {
            header: 'Actions',
            actions: true,
            cell: (v: Vendor) => (
              <Button variant="secondary" size="sm" aria-label={`Edit ${v.name}`} onClick={() => setDialog({ vendor: v })}>
                Edit
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <>
      <PageHeader title="Vendors" actions={add} />
      <FilterBar
        list={list}
        searchLabel="Search vendors"
        statusOptions={[
          { value: 'ACTIVE', label: 'Active' },
          { value: 'INACTIVE', label: 'Inactive' },
        ]}
      />
      <Panel flush>
        <QueryView query={query}>
          {({ items, total, pageSize }) =>
            items.length === 0 ? (
              <EmptyState
                title={list.isFiltered ? 'No vendors match these filters' : 'No vendors yet'}
                action={!list.isFiltered && add}
              >
                {!list.isFiltered && 'Add the companies you buy from.'}
              </EmptyState>
            ) : (
              <>
                <DataTable caption="Vendors" rows={items} columns={columns} />
                <Pagination page={list.page} pageSize={pageSize} total={total} onChange={list.setPage} />
              </>
            )
          }
        </QueryView>
      </Panel>
      {dialog && <VendorDialog vendor={dialog.vendor} onClose={() => setDialog(null)} />}
    </>
  );
}
