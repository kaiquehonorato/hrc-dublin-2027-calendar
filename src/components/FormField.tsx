import type { ReactNode } from 'react'

interface FormFieldProps {
  /** The control's id. The hint and error get `${id}-hint` and `${id}-error`. */
  id: string
  label: string
  hint?: string
  error?: string
  children: ReactNode
}

/** A label, one control, an optional hint and an optional error message. */
export function FormField({ id, label, hint, error, children }: FormFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs uppercase tracking-widest text-bone/70">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-bone/60">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-xs text-alert">
          {error}
        </p>
      )}
    </div>
  )
}
