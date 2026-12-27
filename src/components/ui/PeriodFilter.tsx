import type { ListParams } from '../../hooks/useListParams';
import { usePeriod } from '../../hooks/usePeriod';
import { toApiError } from '../../lib/api';
import { InputField, SelectField } from './Field';

export function PeriodFilter({ list, error }: { list: ListParams; error?: unknown }) {
  const period = usePeriod(list);
  const fields = error ? toApiError(error).fields : undefined;
  return (
    <>
      <div className="w-44">
        <SelectField
          label="Period"
          hideLabel
          value={period.preset}
          onChange={(e) => period.choose(e.target.value)}
          options={period.options}
        />
      </div>
      <div className="flex flex-wrap items-start gap-3">
        {(['from', 'to'] as const).map((name) => (
          <label key={name} className="flex items-baseline gap-2 text-sm text-muted">
            {name === 'from' ? 'From' : 'to'}
            <div className="w-40">
              <InputField
                label={name === 'from' ? 'From' : 'To'}
                hideLabel
                type="date"
                value={period[name]}
                error={fields?.[name]?.[0]}
                onChange={(e) => list.set(name, e.target.value)}
              />
            </div>
          </label>
        ))}
      </div>
    </>
  );
}
