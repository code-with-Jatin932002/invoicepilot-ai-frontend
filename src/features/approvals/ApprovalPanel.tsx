import { CircleCheck, CircleX, TriangleAlert, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ActionDialog } from '../../components/ui/ActionDialog';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { SelectField, TextareaField } from '../../components/ui/Field';
import { Panel } from '../../components/ui/Panel';
import { ErrorState } from '../../components/ui/States';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../hooks/useToast';
import type { ApiError } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import { invoiceName, type InvoiceDetail } from '../invoices/api';
import { fieldLabel } from '../invoices/fields';
import {
  APPROVAL_STATUS,
  useAssignApprovalMutation,
  useGetWorkflowQuery,
  useTakeStepMutation,
  type ApprovalRequest,
  type Check,
  type Decision,
  type Workflow,
} from './api';
import { DecisionButtons } from './DecisionButtons';

const ANYONE = { value: '', label: 'Anyone who may approve' };
const toOptions = (people: Workflow['approvers']) => [ANYONE, ...people.map(({ id, name }) => ({ value: id, label: name }))];

const SOURCES: Record<Check['source'], string> = {
  DETAILS: 'The details are complete and add up',
  DUPLICATE: 'It is not a duplicate',
  ORDER: 'It fits the purchase order',
};

function CheckLine({ icon: Icon, color, children }: { icon: LucideIcon; color: string; children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <Icon size={16} aria-hidden className={`mt-0.5 shrink-0 ${color}`} />
      <div className="min-w-0 break-words text-ink">{children}</div>
    </li>
  );
}

/** The three checks, each with what stops the invoice or what the approver should know. */
interface CheckListProps {
  checks: NonNullable<Workflow['checks']>;
  invoiceId: string;
  /** The points about the details are already listed below, together with the doubts of the AI. */
  isInReview: boolean;
}

function CheckList({ checks, invoiceId, isInReview }: CheckListProps) {
  const describe = (check: Check) => (
    <>
      {check.field && <span className="font-medium">{fieldLabel(check.field)}: </span>}
      {check.message}
      {check.source !== 'DETAILS' && (
        <>
          {check.message.endsWith('.') ? ' ' : '. '}
          <Link
            to={check.invoiceId ? `/invoices/${check.invoiceId}` : `/invoices/${invoiceId}/matching`}
            className="text-accent underline"
          >
            {check.invoiceId ? 'Open that invoice' : 'Compare'}
          </Link>
        </>
      )}
    </>
  );
  return (
    <ul aria-label="Checks" className="space-y-2.5 text-sm">
      {(Object.keys(SOURCES) as Check['source'][]).flatMap((source) => {
        const blockers = checks.blockers.filter((c) => c.source === source);
        const warnings = checks.warnings.filter((c) => c.source === source);
        if (isInReview && source === 'DETAILS' && blockers.length) {
          return [
            <CheckLine key={source} icon={CircleX} color="text-negative">
              The details are not complete or do not add up. See the points to check below.
            </CheckLine>,
          ];
        }
        return [
          ...blockers.map((check, i) => (
            <CheckLine key={`${source}b${i}`} icon={CircleX} color="text-negative">
              <span className="sr-only">Has to be cleared up: </span>
              {describe(check)}
            </CheckLine>
          )),
          ...warnings.map((check, i) => (
            <CheckLine key={`${source}w${i}`} icon={TriangleAlert} color="text-caution">
              <span className="sr-only">Please note: </span>
              {describe(check)}
            </CheckLine>
          )),
          ...(blockers.length + warnings.length
            ? []
            : [
                <CheckLine key={source} icon={CircleCheck} color="text-positive">
                  {SOURCES[source]}
                </CheckLine>,
              ]),
        ];
      })}
    </ul>
  );
}

function RequestItem({ request }: { request: ApprovalRequest }) {
  const { label, tone } = APPROVAL_STATUS[request.status];
  return (
    <li className="space-y-1 py-3 text-sm first:pt-0 last:pb-0">
      <Badge tone={tone}>{label}</Badge>
      <p className="text-muted">
        Submitted by {request.requestedByName}, {formatDateTime(request.requestedAt)}
      </p>
      {request.note && <p className="break-words whitespace-pre-line text-ink">“{request.note}”</p>}
      {request.decidedAt && (
        <p className="text-muted">
          Answered by {request.decidedByName}, {formatDateTime(request.decidedAt)}
        </p>
      )}
      {request.comment && <p className="break-words whitespace-pre-line text-ink">“{request.comment}”</p>}
    </li>
  );
}

const INTRO: Partial<Record<InvoiceDetail['status'], string>> = {
  NEEDS_REVIEW: 'Finish the review once the details agree with the document. Then the invoice can be submitted.',
  READY_FOR_APPROVAL: 'The review is finished. Any change opens it again.',
};

/** Everything between the review and the payment. */
export function ApprovalPanel({ invoice }: { invoice: InvoiceDetail }) {
  const { currentData: workflow, error, isFetching, refetch } = useGetWorkflowQuery(invoice.id);
  const [dialog, setDialog] = useState<'submit' | 'assign' | 'pay' | null>(null);
  const [takeStep, { isLoading }] = useTakeStepMutation();
  const [assign] = useAssignApprovalMutation();
  const toast = useToast();

  if (!workflow) {
    return (
      <Panel title="Approval">
        {error && !isFetching ? <ErrorState error={error} onRetry={refetch} /> : <Skeleton className="h-20" />}
      </Panel>
    );
  }
  const { can, checks, pending, history, approvers } = workflow;
  const latest = history[0];
  const isReturned = invoice.status === 'NEEDS_REVIEW' && latest?.status === 'CHANGES_REQUESTED';
  const answered = history.filter((request) => request.status !== 'PENDING' && !(isReturned && request === latest));
  const isBlocked = !!checks?.blockers.length;
  const allowed: Decision[] = [
    ...(can.approve && !isBlocked ? (['approve'] as const) : []),
    ...(can.requestChanges ? (['request-changes'] as const) : []),
    ...(can.reject ? (['reject'] as const) : []),
  ];
  const finish = () =>
    takeStep({ invoiceId: invoice.id, step: 'complete-review' })
      .unwrap()
      .then(() => toast('Review finished'))
      .catch((err: ApiError) => toast(err.message, 'error'));

  return (
    <Panel title="Approval" description={INTRO[invoice.status]}>
      <div className="space-y-5">
        {isReturned && (
          <div className="rounded-md border border-line bg-subtle px-4 py-3 text-sm">
            <p className="font-medium text-ink">{latest.decidedByName} asked for changes</p>
            <p className="mt-1 break-words whitespace-pre-line text-ink">{latest.comment}</p>
          </div>
        )}
        {pending && (
          <div className="flex flex-wrap items-start justify-between gap-3 text-sm">
            <div className="min-w-0 space-y-1">
              <p className="text-ink">
                Waiting for <span className="font-medium">{pending.assignee?.name ?? 'anyone who may approve'}</span>
              </p>
              <p className="text-muted">
                Submitted by {pending.requestedByName}, {formatDateTime(pending.requestedAt)}
              </p>
              {pending.note && <p className="break-words whitespace-pre-line text-ink">“{pending.note}”</p>}
            </div>
            {can.assign && (
              <Button variant="secondary" size="sm" onClick={() => setDialog('assign')}>
                Change approver
              </Button>
            )}
          </div>
        )}
        {checks && <CheckList checks={checks} invoiceId={invoice.id} isInReview={invoice.status === 'NEEDS_REVIEW'} />}
        {workflow.approveBlockedReason && <p className="text-sm text-muted">{workflow.approveBlockedReason}.</p>}
        {(allowed.length > 0 || can.completeReview || can.submit || can.markPaid) && (
          <div className="flex flex-wrap gap-2">
            {can.completeReview && (
              <Button size="sm" pending={isLoading} disabled={isBlocked} onClick={() => void finish()}>
                Finish review
              </Button>
            )}
            {can.submit && (
              <Button size="sm" onClick={() => setDialog('submit')}>
                Submit for approval
              </Button>
            )}
            {can.markPaid && (
              <Button size="sm" onClick={() => setDialog('pay')}>
                Mark as paid
              </Button>
            )}
            <DecisionButtons
              invoiceId={invoice.id}
              approvalId={pending?.id ?? null}
              label={invoiceName(invoice)}
              allowed={allowed}
            />
          </div>
        )}
        {answered.length > 0 && (
          <div className="border-t border-line pt-4">
            <h3 className="mb-3 text-sm font-medium text-ink">Earlier decisions</h3>
            <ol className="divide-y divide-line">
              {answered.map((request) => (
                <RequestItem key={request.id} request={request} />
              ))}
            </ol>
          </div>
        )}
        {!checks && !answered.length && <p className="text-sm text-muted">There was no request for approval.</p>}
      </div>
      {dialog === 'submit' && (
        <ActionDialog
          title="Submit for approval"
          confirmLabel="Submit for approval"
          onClose={() => setDialog(null)}
          onConfirm={async ({ assigneeId, comment }) => {
            await takeStep({
              invoiceId: invoice.id,
              step: 'submit',
              assigneeId: assigneeId || null,
              comment: comment?.trim() || undefined,
            }).unwrap();
            toast('Invoice submitted');
          }}
        >
          <p>The invoice cannot be changed while it waits for a decision.</p>
          <SelectField label="Approver" name="assigneeId" options={toOptions(approvers)} />
          <TextareaField label="Comment (optional)" name="comment" maxLength={1000} />
        </ActionDialog>
      )}
      {dialog === 'assign' && pending && (
        <ActionDialog
          title="Change approver"
          confirmLabel="Save approver"
          onClose={() => setDialog(null)}
          onConfirm={async ({ assigneeId }) => {
            await assign({ invoiceId: invoice.id, approvalId: pending.id, assigneeId: assigneeId || null }).unwrap();
            toast('Approver changed');
          }}
        >
          <p>The new approver is notified. Admins can always decide as well.</p>
          <SelectField label="Approver" name="assigneeId" defaultValue={pending.assignee?.id ?? ''} options={toOptions(approvers)} />
        </ActionDialog>
      )}
      {dialog === 'pay' && (
        <ActionDialog
          title="Mark as paid"
          confirmLabel="Mark as paid"
          onClose={() => setDialog(null)}
          onConfirm={async ({ comment }) => {
            await takeStep({ invoiceId: invoice.id, step: 'mark-paid', comment: comment?.trim() || undefined }).unwrap();
            toast('Invoice marked as paid');
          }}
        >
          <p>This only records a payment that was made elsewhere. It cannot be undone.</p>
          <TextareaField label="Payment reference (optional)" name="comment" maxLength={1000} />
        </ActionDialog>
      )}
    </Panel>
  );
}
