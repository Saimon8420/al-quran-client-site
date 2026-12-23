import type { ReactNode } from 'react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

/** One-of-many choice: thin wrapper; the look lives in ui/toggle.tsx. */
export function Choice<T extends string>({ value, onChange, options, label, className }: { value: T; onChange: (v: T) => void; options: [T, ReactNode][]; label: string; className?: string }) {
  return (
    <ToggleGroup type="single" value={value} onValueChange={(v) => v && onChange(v as T)} aria-label={label} className={className}>
      {options.map(([k, l]) => (
        <ToggleGroupItem key={k} value={k}>{l}</ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
/** Many-of-many choice. */
export function MultiChoice({ value, onChange, options, label }: { value: string[]; onChange: (v: string[]) => void; options: [string, string][]; label: string }) {
  return (
    <ToggleGroup type="multiple" value={value} onValueChange={onChange} aria-label={label}>
      {options.map(([k, l]) => (
        <ToggleGroupItem key={k} value={k}>{l}</ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
