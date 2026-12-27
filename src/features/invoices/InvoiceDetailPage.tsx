import { MessageCircleQuestion, Pencil, ScanText, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ActionDialog } from '../../components/ui/ActionDialog';
import { Alert } from '../../components/ui/Alert';
import { Button, ButtonLink } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { QueryView } from '../../components/ui/States';
import { Timeline } from '../../components/ui/Timeline';
import { useToast } from '../../hooks/useToast';
import type { ApiError } from '../../lib/api';
import { AiTextPanel } from '../ai/AiTextPanel';
import { CategoryPanel } from '../ai/CategoryPanel';
import { ApprovalPanel } from '../approvals/ApprovalPanel';
import { CommentPanel } from '../approvals/CommentPanel';
import { useCan } from '../auth/hooks';
import { DocumentPanel } from '../documents/DocumentPanel';
import { ExtractionPanel } from '../documents/ExtractionPanel';
import { ReadingNotice } from '../documents/ReadingNotice';
import { ReviewPanel } from '../documents/ReviewPanel';
import { DuplicatePanel } from '../duplicates/DuplicatePanel';
import {
  invoiceName,
  invoicesApi,
  useDeleteInvoiceMutation,
  useExtractInvoiceMutation,
  useGetInvoiceQuery,
  type InvoiceDetail,
} from './api';
import { fieldLabel, INVOICE_FIELDS } from './fields';
import { InvoiceFacts } from './InvoiceFacts';
import { InvoiceForm } from './InvoiceForm';
import { InvoiceStatusBadge } from './InvoiceTable';
import { OrderPanel } from './OrderPanel';

const back = { to: '/invoices', label: 'Invoices' };

function Invoice({ invoice }: { invoice: InvoiceDetail }) {
  const can = useCan();
  const toast = useToast();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'view' | 'edit' | 'delete' | 'extract'>('view');
  const [deleteInvoice] = useDeleteInvoiceMutation();
  const [extractInvoice, extraction] = useExtractInvoiceMutation();
  const recordUrl = `/invoices/${invoice.id}`;
  const isProcessing = invoice.status === 'PROCESSING';
  const hasDetails = !['UPLOADED', 'PROCESSING', 'FAILED'].includes(invoice.status);
  const readAgain = () =>
    extractInvoice(invoice.id)
      .unwrap()
      .catch((err: ApiError) => toast(err.message, 'error'));
  const name = invoiceName(invoice);
  const isEditing = mode === 'edit' && invoice.isEditable;

  return (
    <div className="space-y-6">
      <PageHeader
        title={name}
        description={<InvoiceStatusBadge status={invoice.status} />}
        back={back}
        actions={
          !isEditing && (
            <>
              {invoice.isDeletable && can('invoice:manage') && (
                <Button variant="danger" onClick={() => setMode('delete')}>
                  <Trash2 size={16} aria-hidden />
                  Delete
                </Button>
              )}
              {invoice.isExtractable && can('invoice:review') && (
                <Button
                  variant="secondary"
                  pending={extraction.isLoading}
                  onClick={() => (hasDetails ? setMode('extract') : void readAgain())}
                >
                  <ScanText size={16} aria-hidden />
                  {invoice.extractions.length ? 'Read again' : 'Read with AI'}
                </Button>
              )}
              {invoice.isEditable && can('invoice:review') && (
                <Button onClick={() => setMode('edit')}>
                  <Pencil size={16} aria-hidden />
                  {hasDetails ? 'Review and edit' : 'Enter details'}
                </Button>
              )}
            </>
          )
        }
      />
      {/* The document stays visible beside the form, so details can be copied from it. */}
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <div className="min-w-0 space-y-6">
          {isEditing ? (
            <InvoiceForm invoice={invoice} onClose={() => setMode('view')} />
          ) : (
            <>
              {isProcessing && <ReadingNotice />}
              {!isProcessing && invoice.extractions[0]?.error && <Alert>{invoice.extractions[0].error}</Alert>}
              {hasDetails && <ApprovalPanel invoice={invoice} />}
              <DuplicatePanel invoiceId={invoice.id} />
              {invoice.status === 'NEEDS_REVIEW' && <ReviewPanel review={invoice.review} fieldLabel={fieldLabel} />}
              {hasDetails && (
                <AiTextPanel
                  title="Summary"
                  path={`invoices/${invoice.id}/summary`}
                  invitation="Get the main points of this invoice in a few sentences."
                  action={
                    can('ai:use') && (
                      <ButtonLink to={`/assistant?invoice=${invoice.id}`} variant="secondary" size="sm">
                        <MessageCircleQuestion size={16} aria-hidden />
                        Ask a question
                      </ButtonLink>
                    )
                  }
                />
              )}
              {hasDetails && <OrderPanel invoice={invoice} />}
              {hasDetails && <CategoryPanel invoice={invoice} />}
              {hasDetails && <InvoiceFacts invoice={invoice} />}
              <CommentPanel invoiceId={invoice.id} />
              <ExtractionPanel recordUrl={recordUrl} runs={invoice.extractions} fields={INVOICE_FIELDS} />
              <Panel title="History">
                <Timeline
                  entries={invoice.history.map(({ description, changedFields, ...entry }) => ({
                    ...entry,
                    text:
                      changedFields.length && entry.actorName
                        ? `${description}: ${changedFields.map(fieldLabel).join(', ')}`
                        : description,
                  }))}
                />
              </Panel>
            </>
          )}
        </div>
        <div className="min-w-0 xl:sticky xl:top-20">
          <DocumentPanel recordUrl={recordUrl} documents={invoice.documents} />
        </div>
      </div>
      {mode === 'extract' && (
        <ActionDialog
          title="Read the document again"
          confirmLabel="Read again"
          onClose={() => setMode('view')}
          onConfirm={() => extractInvoice(invoice.id).unwrap()}
        >
          <p>The AI reads the document again and replaces the current details, including corrections made by hand.</p>
        </ActionDialog>
      )}
      {mode === 'delete' && (
        <ActionDialog
          title="Delete invoice"
          confirmLabel="Delete invoice"
          onClose={() => setMode('view')}
          onConfirm={async () => {
            await deleteInvoice(invoice.id).unwrap();
            toast('Invoice deleted');
            navigate('/invoices', { replace: true });
          }}
        >
          <p>{name} and its file will be deleted permanently.</p>
        </ActionDialog>
      )}
    </div>
  );
}

export function Component() {
  const { id = '' } = useParams();
  const { data: known } = invoicesApi.endpoints.getInvoice.useQueryState(id);
  const { currentData, ...query } = useGetInvoiceQuery(id, {
    pollingInterval: known?.status === 'PROCESSING' ? 2000 : 0,
  });
  return (
    <>
      {!currentData && <PageHeader title="Invoice" back={back} />}
      <QueryView query={{ ...query, data: currentData }}>{(invoice) => <Invoice key={id} invoice={invoice} />}</QueryView>
    </>
  );
}
