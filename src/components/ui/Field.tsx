import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

const controlClass =
  'w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-2 focus:outline-offset-0 focus:outline-accent/30 disabled:bg-subtle disabled:text-muted aria-invalid:border-negative';

interface Labelled {
  label: string;
  hideLabel?: boolean;
  hint?: string;
  error?: string;
}

function Field({ id, label, hideLabel, hint, error, children }: Labelled & { id: string; children: ReactNode }) {
  const note = error ?? hint;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1.5 block text-sm font-medium text-ink'}>
        {label}
      </label>
      {children}
      {note && (
        <p id={`${id}-note`} className={`mt-1.5 text-sm ${error ? 'text-negative' : 'text-muted'}`}>
          {note}
        </p>
      )}
    </div>
  );
}

const describe = (id: string, { hint, error }: Labelled) => ({
  id,
  'aria-invalid': !!error,
  'aria-describedby': (error ?? hint) ? `${id}-note` : undefined,
});

/** `trailing` is a button inside the right end of the input. */
export function InputField(props: InputHTMLAttributes<HTMLInputElement> & Labelled & { trailing?: ReactNode }) {
  const { label, hideLabel, hint, error, trailing, ...rest } = props;
  const id = useId();
  return (
    <Field id={id} label={label} hideLabel={hideLabel} hint={hint} error={error}>
      <div className="relative">
        <input className={`${controlClass} h-9 ${trailing ? 'pr-11' : ''}`} {...describe(id, props)} {...rest} />
        {trailing}
      </div>
    </Field>
  );
}

export function TextareaField(props: TextareaHTMLAttributes<HTMLTextAreaElement> & Labelled) {
  const { label, hideLabel, hint, error, ...rest } = props;
  const id = useId();
  return (
    <Field id={id} label={label} hideLabel={hideLabel} hint={hint} error={error}>
      <textarea rows={3} className={`${controlClass} py-2`} {...describe(id, props)} {...rest} />
    </Field>
  );
}

export function CheckboxField({ label, hint, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint: string }) {
  return (
    <label className="flex items-start gap-3 text-sm">
      <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-accent" {...rest} />
      <span>
        <span className="font-medium text-ink">{label}</span>
        <span className="block text-muted">{hint}</span>
      </span>
    </label>
  );
}

export interface Option {
  value: string;
  label: string;
  disabled?: boolean;
}

export function SelectField(props: SelectHTMLAttributes<HTMLSelectElement> & Labelled & { options: Option[] }) {
  const { label, hideLabel, hint, error, options, ...rest } = props;
  const id = useId();
  return (
    <Field id={id} label={label} hideLabel={hideLabel} hint={hint} error={error}>
      <select className={`${controlClass} h-9 pr-8`} {...describe(id, props)} {...rest}>
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}
