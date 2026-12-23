import { useState } from 'react'
import { ChevronsUpDown, Check } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Button } from '@/components/ui/button'
import { SURAHS } from '@/lib/quran'
import { cn } from '@/lib/utils'

/** Searchable surah picker: type a name, meaning or number. */
export function SurahPicker({ value, onChange, label, className }: { value?: number; onChange: (n: number) => void; label?: string; className?: string }) {
  const [open, setOpen] = useState(false)
  const s = value ? SURAHS[value - 1] : null
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" aria-expanded={open} aria-label="Choose a surah" className={cn('justify-between rounded-xl bg-card font-semibold', className)}>
          <span className="truncate">{label ?? (s ? `${s.n}. ${s.en}` : 'Choose a surah')}</span>
          <ChevronsUpDown className="size-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0" align="start">
        <Command filter={(v, q) => (v.toLowerCase().includes(q.toLowerCase().trim()) ? 1 : 0)}>
          <CommandInput placeholder="Search surah, meaning or number…" />
          <CommandList className="max-h-[340px]">
            <CommandEmpty>No surah found.</CommandEmpty>
            <CommandGroup>
              {SURAHS.map((x) => (
                <CommandItem key={x.n} value={`${x.n} ${x.en} ${x.meaning}`} onSelect={() => (onChange(x.n), setOpen(false))}>
                  <span className="w-7 text-xs font-bold text-muted-foreground tabular-nums">{x.n}</span>
                  <span className="flex-1 truncate">{x.en} <span className="text-muted-foreground text-xs">· {x.meaning}</span></span>
                  <span className="q text-base">{x.ar.replace(/^سُورَةُ\s*/, '')}</span>
                  <Check className={cn('size-4', value === x.n ? 'opacity-100' : 'opacity-0')} />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
