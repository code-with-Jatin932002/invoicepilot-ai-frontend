import { Eye, EyeOff } from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import { InputField } from './Field';

/** A password that can be shown while typing. */
export function PasswordField(props: Omit<ComponentProps<typeof InputField>, 'type' | 'trailing'>) {
  const [isVisible, setIsVisible] = useState(false);
  const Icon = isVisible ? EyeOff : Eye;
  return (
    <InputField
      {...props}
      type={isVisible ? 'text' : 'password'}
      autoCapitalize="none"
      spellCheck={false}
      trailing={
        <button
          type="button"
          onClick={() => setIsVisible(!isVisible)}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md text-muted hover:text-ink"
        >
          <Icon size={18} aria-hidden />
          <span className="sr-only">{isVisible ? 'Hide password' : 'Show password'}</span>
        </button>
      }
    />
  );
}
