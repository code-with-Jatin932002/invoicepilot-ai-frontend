import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ListParams } from '../../hooks/useListParams';
import { Button } from './Button';
import { InputField, SelectField, type Option } from './Field';

interface Props {
  list: ListParams;
  searchLabel?: string;
  statusOptions?: Option[];
  children?: ReactNode;
}

function SearchInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [text, setText] = useState(value);
  const [applied, setApplied] = useState(value);
  const timer = useRef<number>(undefined);
  const latest = useRef(onChange);

  // Follows changes to the filter, by "Clear filters" or the back button,
  // but not the echo of an earlier keystroke while the user is still typing.
  if (value !== applied) {
    setApplied(value);
    if (!text.trim().startsWith(value) || value === '') setText(value);
  }

  // The delayed call must see the filters as they are then, not as they were while typing.
  useEffect(() => {
    latest.current = onChange;
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <InputField
      label={label}
      hideLabel
      type="search"
      placeholder={label}
      value={text}
      maxLength={100}
      onChange={({ target }) => {
        setText(target.value);
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => latest.current(target.value.trim()), 300);
      }}
    />
  );
}

export function FilterBar({ list, searchLabel, statusOptions, children }: Props) {
  return (
    <div role="search" className="flex flex-wrap items-start gap-3">
      {searchLabel && (
        <div className="w-full sm:w-72">
          <SearchInput
            label={searchLabel}
            value={list.get('search')}
            onChange={(value) => list.set('search', value)}
          />
        </div>
      )}
      {statusOptions && (
        <div className="w-44">
          <SelectField
            label="Status"
            hideLabel
            value={list.get('status')}
            onChange={(e) => list.set('status', e.target.value)}
            options={[{ value: '', label: 'All statuses' }, ...statusOptions]}
          />
        </div>
      )}
      {children}
      {list.isFiltered && (
        <Button variant="ghost" onClick={list.clear}>
          Clear filters
        </Button>
      )}
    </div>
  );
}
