import { SendHorizontal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BarList } from '../../components/charts/BarList';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Field';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { EmptyState, QueryView } from '../../components/ui/States';
import { toApiError } from '../../lib/api';
import { formatMoney } from '../../lib/format';
import { invoiceName, useGetInvoiceQuery } from '../invoices/api';
import { InvoiceTable } from '../invoices/InvoiceTable';
import { useAskMutation, useGetAssistantQuery, type Answer } from './api';

interface Turn {
  id: string;
  question: string;
  answer?: Answer;
  error?: string;
}

const GENERAL = [
  'Show me pending invoices.',
  'Which vendor has the highest expenses?',
  'What are the major financial discrepancies?',
  'What should I look at first?',
];
const ABOUT_INVOICE = ['Summarize this invoice.', 'Explain why this invoice failed PO matching.'];

/** The records come from the database, not from the AI. */
function AnswerView({ answer }: { answer: Answer }) {
  const { text, isAiWritten, invoices, spending } = answer;
  return (
    <div className="space-y-4">
      <div>
        <p className="max-w-prose text-sm whitespace-pre-line text-ink">{text}</p>
        {isAiWritten && <p className="mt-1.5 text-xs text-muted">Written by AI. Check the record before you act on it.</p>}
      </div>
      {spending?.currencies.map(({ currency, total, groups }) => (
        <div key={currency} className="max-w-xl">
          <p className="mb-3 text-sm text-muted">
            {formatMoney(total, currency)} in total, without rejected invoices
          </p>
          <BarList
            items={groups.map((group) => ({
              key: group.name,
              label: group.name,
              value: Number(group.total),
              display: `${formatMoney(group.total, currency)} (${group.share}%)`,
            }))}
          />
        </div>
      ))}
      {!!invoices?.length && (
        <Panel flush>
          <InvoiceTable invoices={invoices} caption="Invoices for this answer" />
        </Panel>
      )}
    </div>
  );
}

function Assistant() {
  const [params] = useSearchParams();
  const openInvoiceId = params.get('invoice');
  const { currentData: openInvoice } = useGetInvoiceQuery(openInvoiceId ?? '', { skip: !openInvoiceId });
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState('');
  const [ask, { isLoading }] = useAskMutation();
  const last = useRef<HTMLLIElement>(null);
  useEffect(() => last.current?.scrollIntoView({ block: 'nearest' }), [turns]);

  const send = async (question: string) => {
    if (!question.trim() || isLoading) return;
    const id = crypto.randomUUID();
    // "It" is the record of the latest answer about one, or else the page that the user came from.
    const about = turns.findLast((t) => t.answer?.invoiceId ?? t.answer?.purchaseOrderId)?.answer;
    setTurns((current) => [...current, { id, question }]);
    setText('');
    const finish = (result: Partial<Turn>) =>
      setTurns((current) => current.map((turn) => (turn.id === id ? { ...turn, ...result } : turn)));
    try {
      const answer = await ask({
        question,
        previousQuestions: turns.slice(-4).map((turn) => turn.question),
        invoiceId: about ? (about.invoiceId ?? null) : openInvoiceId,
        purchaseOrderId: about?.purchaseOrderId ?? null,
      }).unwrap();
      finish({ answer });
    } catch (err) {
      finish({ error: toApiError(err).message });
    }
  };

  return (
    <div className="space-y-6">
      {turns.length > 0 && (
        <ol aria-label="Conversation" aria-live="polite" className="space-y-6">
          {turns.map((turn, index) => (
            <li key={turn.id} ref={index === turns.length - 1 ? last : undefined} className="scroll-mb-40 space-y-3">
              <h2 className="text-base font-semibold break-words text-ink">{turn.question}</h2>
              {turn.answer && <AnswerView answer={turn.answer} />}
              {turn.error && <Alert>{turn.error}</Alert>}
              {!turn.answer && !turn.error && <p className="animate-pulse text-sm text-muted">Looking it up…</p>}
            </li>
          ))}
        </ol>
      )}
      <Panel>
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void send(text);
          }}
        >
          <div className="min-w-0 flex-1">
            <InputField
              label={openInvoice && !turns.length ? `Question about ${invoiceName(openInvoice)} or anything else` : 'Your question'}
              value={text}
              maxLength={500}
              autoComplete="off"
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          <Button type="submit" pending={isLoading} disabled={!text.trim()}>
            <SendHorizontal size={16} aria-hidden />
            Ask
          </Button>
        </form>
        <ul aria-label="Examples" className="mt-4 flex flex-wrap gap-2">
          {[...(openInvoice ? ABOUT_INVOICE : []), ...GENERAL].map((example) => (
            <li key={example}>
              <Button variant="secondary" size="sm" disabled={isLoading} onClick={() => void send(example)}>
                {example}
              </Button>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

export function Component() {
  const query = useGetAssistantQuery();
  return (
    <>
      <PageHeader
        title="AI assistant"
        description="Ask about your invoices, orders and spending. It only looks things up and never approves or pays anything."
      />
      <QueryView query={query}>
        {({ isAvailable }) =>
          isAvailable ? (
            <Assistant />
          ) : (
            <Panel>
              <EmptyState title="The AI assistant is off">An admin can turn it on in the organization settings.</EmptyState>
            </Panel>
          )
        }
      </QueryView>
    </>
  );
}
