import type { ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

const base =
  'inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-55';

const variants = {
  primary: 'bg-accent text-on-accent hover:bg-accent-hover',
  secondary: 'border border-line-strong bg-surface text-ink hover:bg-subtle',
  ghost: 'text-muted hover:bg-subtle hover:text-ink',
  danger: 'text-negative hover:bg-negative-soft',
};
const sizes = { md: 'h-9 px-3.5', sm: 'h-8 px-2.5', icon: 'size-9' };

interface Style {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
}

const styles = ({ variant = 'primary', size = 'md' }: Style, className = '') =>
  `${base} ${variants[variant]} ${sizes[size]} ${className}`;

export function Button({
  variant,
  size,
  pending,
  disabled,
  className,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & Style & { pending?: boolean }) {
  return (
    <button
      type={type}
      disabled={disabled || pending}
      aria-busy={pending}
      className={styles({ variant, size }, className)}
      {...props}
    />
  );
}

export function ButtonLink({ variant, size, className, ...props }: LinkProps & Style & { className?: string }) {
  return <Link className={styles({ variant, size }, className)} {...props} />;
}
