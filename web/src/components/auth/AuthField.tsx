import type { InputHTMLAttributes } from "react";

type AuthFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  id: string;
  errors?: string[];
};

export function AuthField({ label, id, errors, ...props }: AuthFieldProps) {
  const hasError = !!errors?.length;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs text-neutral-600">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={hasError || undefined}
        aria-describedby={hasError ? `${id}-error` : undefined}
        className={`h-12 w-full rounded-md border bg-surface px-3.5 text-[15px] text-text outline-none placeholder:text-neutral-500 focus-visible:border-accent ${
          hasError ? "border-crit" : "border-line-strong"
        }`}
        {...props}
      />
      {hasError ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-crit">
          {errors[0]}
        </p>
      ) : null}
    </div>
  );
}
