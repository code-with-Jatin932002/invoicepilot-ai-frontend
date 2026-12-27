import { Sparkles } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { SelectField } from '../../components/ui/Field';
import { Panel } from '../../components/ui/Panel';
import { useToast } from '../../hooks/useToast';
import type { ApiError } from '../../lib/api';
import { useCan } from '../auth/hooks';
import {
  CATEGORY_NAMES,
  useChooseCategoryMutation,
  useGetAiTextQuery,
  useSuggestCategoryMutation,
  type CategoryState,
  type ExpenseCategory,
} from './api';

const options = [
  { value: '', label: 'No category' },
  ...Object.entries(CATEGORY_NAMES).map(([value, label]) => ({ value, label })),
];

export function CategoryPanel({ invoice }: { invoice: CategoryState & { id: string } }) {
  const [choose, choice] = useChooseCategoryMutation();
  const [suggest, suggestion] = useSuggestCategoryMutation();
  const { currentData } = useGetAiTextQuery(`invoices/${invoice.id}/summary`);
  const can = useCan();
  const toast = useToast();
  const { category, categorySource, categoryConfidence } = invoice;
  const isSuggested = categorySource === 'AI';
  const canChoose = can('invoice:review');

  const save = (value: string) =>
    choose({ invoiceId: invoice.id, category: (value || null) as ExpenseCategory | null })
      .unwrap()
      .then(() => toast('Category saved'))
      .catch((err: ApiError) => toast(err.message, 'error'));

  return (
    <Panel
      title="Expense category"
      action={isSuggested && <Badge tone="caution">{categoryConfidence === 'LOW' ? 'AI is unsure' : 'Suggested by AI'}</Badge>}
    >
      {canChoose ? (
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-0 flex-1 basis-56">
            <SelectField
              label="Expense category"
              hideLabel
              value={category ?? ''}
              disabled={choice.isLoading || suggestion.isLoading}
              onChange={(e) => void save(e.target.value)}
              options={options}
            />
          </div>
          {isSuggested && category && (
            <Button pending={choice.isLoading} onClick={() => void save(category)}>
              Confirm
            </Button>
          )}
          {!category && currentData?.isAvailable && can('ai:use') && (
            <Button
              variant="secondary"
              pending={suggestion.isLoading}
              onClick={() =>
                void suggest(invoice.id)
                  .unwrap()
                  .catch((err: ApiError) => toast(err.message, 'error'))
              }
            >
              <Sparkles size={16} aria-hidden />
              Suggest with AI
            </Button>
          )}
        </div>
      ) : (
        <p className="text-sm text-ink">{category ? CATEGORY_NAMES[category] : 'No category'}</p>
      )}
    </Panel>
  );
}
