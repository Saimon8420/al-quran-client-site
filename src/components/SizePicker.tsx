import { useState } from 'react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { SIZE_GROUPS, SIZES } from '@/cards/sizes'

/** Card sizes by what they are for. Each tile draws the real shape. */
export function SizePicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const home = SIZE_GROUPS.find((g) => g.sizes.some((s) => s.id === value))!.id
  const [tab, setTab] = useState(home)
  const group = SIZE_GROUPS.find((g) => g.id === tab)!
  const now = SIZES.find((s) => s.id === value)!
  return (
    <>
      <div className="sz-h">
        <span className="lbl">Size</span>
        <span className="sz-px">{now.name}, {now.px[0]} × {now.px[1]}</span>
      </div>
      <div className="sz-tabs" role="group" aria-label="What the card is for">
        {SIZE_GROUPS.map((g) => (
          <button key={g.id} type="button" aria-pressed={tab === g.id} className={tab === g.id ? 'on' : ''} onClick={() => setTab(g.id)}>
            {g.name}{home === g.id && tab !== g.id && <i aria-hidden />}
          </button>
        ))}
      </div>
      <ToggleGroup type="single" value={value} onValueChange={(v) => v && onChange(v)} aria-label={`${group.name} sizes`} className="sz-g">
        {group.sizes.map((s) => {
          const k = 24 / Math.max(...s.px)
          return (
            <ToggleGroupItem key={s.id} value={s.id} className="sz" aria-label={`${s.name} ${s.for}, ${s.px[0]} by ${s.px[1]} pixels`}>
              <span className="sz-s"><i style={{ width: s.px[0] * k, height: s.px[1] * k }} /></span>
              <b>{s.name}</b>
              <small>{s.for}</small>
            </ToggleGroupItem>
          )
        })}
      </ToggleGroup>
    </>
  )
}
