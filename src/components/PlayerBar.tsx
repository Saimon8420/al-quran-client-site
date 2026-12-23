import { useState } from 'react'
import { Link } from 'react-router'
import { Icon } from './Icon'
import { Choice } from './Choice'
import { Toggle } from '@/components/ui/toggle'
import { player, usePlayer } from '@/lib/player'
import { SURAHS, RECITERS } from '@/lib/quran'

export function PlayerBar() {
  const p = usePlayer()
  const [open, setOpen] = useState(false)
  if (!p.queue.length) return null
  const t = p.queue[p.i]
  const reciter = RECITERS.find((r) => r.id === p.reciter)?.label ?? p.reciter
  const first = p.queue[0], last = p.queue[p.queue.length - 1]
  return (
    <div className="player" role="region" aria-label="Recitation player">
      <div className="prow">
        <button className="pp" onClick={player.toggle} aria-label={p.playing ? 'Pause' : 'Play'}>
          <Icon name={p.playing ? 'pause' : 'play'} fill />
        </button>
        <div className="pmeta">
          <b>
            <Link to={`/surah/${t.s}#${t.n}`}>{SURAHS[t.s - 1].en} · ayah {t.n}</Link>
          </b>
          <small>{p.waiting ? 'Your turn — say it back' : `${reciter}${p.repeatEach > 1 ? ` · ${p.rep + 1}/${p.repeatEach}` : ''}${p.speed !== 1 ? ` · ${p.speed}×` : ''}`}</small>
        </div>
        <button className="ib" onClick={() => player.step(-1)} aria-label="Previous ayah"><Icon name="prev" /></button>
        <button className="ib" onClick={() => player.step(1)} aria-label="Next ayah"><Icon name="next" /></button>
        <button className="ib" onClick={() => setOpen(!open)} aria-label="Practice options" aria-expanded={open} style={open ? { background: '#ffffff22' } : undefined}><Icon name="repeat" /></button>
        <button className="ib" onClick={player.stop} aria-label="Close player"><Icon name="x" /></button>
      </div>
      {open && (
        <div className="popts">
          <Toggle size="sm" pressed={p.loopRange} onPressedChange={(v) => player.set({ loopRange: v })}>Loop {first.n}–{last.n}</Toggle>
          <Toggle size="sm" pressed={p.myTurn} onPressedChange={(v) => player.set({ myTurn: v })}>Pause after each ayah · my turn</Toggle>
          <Choice label="Repeat each ayah" value={String(p.repeatEach)} onChange={(v) => player.set({ repeatEach: +v })} options={[['1', 'Each ayah 1×'], ['3', '3×'], ['5', '5×']]} />
          <Choice label="Speed" value={String(p.speed)} onChange={(v) => player.set({ speed: +v })} options={[['0.75', 'Speed 0.75×'], ['1', '1×'], ['1.25', '1.25×']]} />
        </div>
      )}
    </div>
  )
}
