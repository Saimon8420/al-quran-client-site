import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select'
import { byLanguage, TRANSLATIONS, TRANSLITERATIONS } from '@/lib/editions'

const GROUPS = byLanguage(TRANSLATIONS)
/** Which text to search: any translation, a transliteration, or the Arabic itself. */
export function SearchIn({ value, onChange, className }: { value: string; onChange: (v: string) => void; className?: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={className} aria-label="Search in"><SelectValue /></SelectTrigger>
      <SelectContent className="max-h-[420px]">
        <SelectGroup><SelectLabel>The Quran</SelectLabel><SelectItem value="quran-simple-clean">Arabic text</SelectItem></SelectGroup>
        {GROUPS.map(([lang, list]) => (
          <SelectGroup key={lang}>
            <SelectLabel>{lang}</SelectLabel>
            {list.map((e) => <SelectItem key={e.id} value={e.id}>{lang}: {e.en}</SelectItem>)}
          </SelectGroup>
        ))}
        <SelectGroup><SelectLabel>Transliteration</SelectLabel>{TRANSLITERATIONS.map((e) => <SelectItem key={e.id} value={e.id}>{e.en}</SelectItem>)}</SelectGroup>
      </SelectContent>
    </Select>
  )
}
