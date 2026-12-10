import { InputHTMLAttributes, forwardRef } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, className = '', ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="mb-1.5 block text-sm font-semibold text-foreground">
            {label}
          </label>
        )}
        <input
          ref={ref}
          aria-invalid={error ? true : undefined}
          className={`h-10 w-full rounded-xl border px-3.5 text-sm placeholder:text-muted-foreground/75 focus:outline-none transition-all ${
            props.readOnly
              ? 'bg-slate-50 text-muted-foreground shadow-none cursor-default focus:ring-0'
              : 'bg-input-background text-foreground shadow-xs focus:border-primary/60 focus:ring-2 focus:ring-ring/20'
          } ${
            error ? 'border-destructive' : props.readOnly ? 'border-border' : 'border-input'
          } ${className}`}
          {...props}
        />
        {error && (
          <p className="mt-1 text-xs text-destructive">{error}</p>
        )}
        {helperText && !error && (
          <p className="mt-1 text-xs text-muted-foreground">{helperText}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
