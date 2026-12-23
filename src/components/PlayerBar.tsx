import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Icon } from './Icon'
import { Choice } from './Choice'
import { Toggle } from '@/components/ui/toggle'
import { Slider } from '@/components/ui/slider'
import { audioEl, player, usePlayer } from '@/lib/player'
import { SURAHS } from '@/lib/quran'
import { reciterName } from '@/lib/editions'

const clock = (t: number) => (Number.isFinite(t) ? `${t >= 3600 ? `${Math.floor(t / 3600)}:` : ''}${String(Math.floor((t % 3600) / 60)).padStart(t >= 3600 ? 2 : 1, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}` : '0:00')

/** Time slider for whole-surah recordings, which can run for over an hour. */
function Seek() {
  const [t, setT] = useState({ at: 0, of: NaN })
  useEffect(() => {
    const a = audioEl()
    const f = () => setT({ at: a.currentTime, of: a.duration })
    const ev = ['timeupdate', 'durationchange', 'emptied']
    ev.forEach((e) => a.addEventListener(e, f))
    return () => ev.forEach((e) => a.removeEventListener(e, f))
  }, [])
  return (
    <div className="pseek">
      <span>{clock(t.at)}</span>
      <Slider min={0} max={Math.max(1, Math.floor(t.of) || 1)} step={1} value={[Math.floor(t.at)]} onValueChange={([v]) => (audioEl().currentTime = v)} disabled={!Number.isFinite(t.of)} aria-label="Position in the recording" />
      <span>{clock(t.of)}</span>
    </div>
  )
}

export function PlayerBar() {
  const p = usePlayer()
  const [open, setOpen] = useState(false)
  if (!p.queue.length) return null
  const t = p.queue[p.i]
  const first = p.queue[0], last = p.queue[p.queue.length - 1]
  const unit = p.full ? 'surah' : 'ayah'
  return (
    <div className="player" role="region" aria-label="Recitation player">
      <div className="prow">
        <button className="pp" onClick={player.toggle} aria-label={p.playing ? 'Pause' : 'Play'}>
          <Icon name={p.playing ? 'pause' : 'play'} fill />
        </button>
        <div className="pmeta">
          <b>
            <Link to={p.full ? `/surah/${t.s}` : `/surah/${t.s}#${t.n}`}>{SURAHS[t.s - 1].en}{p.full ? '' : `, ayah ${t.n}`}</Link>
          </b>
          <small role={p.err ? 'alert' : undefined}>{p.err || (p.waiting ? 'Your turn: say it back' : [reciterName(p.reciter), p.repeatEach > 1 && `${p.rep + 1} of ${p.repeatEach}`, p.speed !== 1 && `${p.speed}×`].filter(Boolean).join(', '))}</small>
        </div>
        <button className="ib" onClick={() => player.step(-1)} aria-label={`Previous ${unit}`}><Icon name="prev" /></button>
        <button className="ib" onClick={() => player.step(1)} aria-label={`Next ${unit}`}><Icon name="next" /></button>
        <button className="ib" onClick={() => setOpen(!open)} aria-label="Practice options" aria-expanded={open} style={open ? { background: '#ffffff22' } : undefined}><Icon name="repeat" /></button>
        <button className="ib" onClick={player.stop} aria-label="Close player"><Icon name="x" /></button>
      </div>
      {p.full && <Seek />}
      {open && (
        <div className="popts">
          {!p.full && <Toggle size="sm" pressed={p.loopRange} onPressedChange={(v) => player.set({ loopRange: v })}>Loop {first.s === last.s ? `${first.n}–${last.n}` : 'this part'}</Toggle>}
          {!p.full && <Toggle size="sm" pressed={p.myTurn} onPressedChange={(v) => player.set({ myTurn: v })}>Pause after each ayah · my turn</Toggle>}
          <Choice label={`Repeat each ${unit}`} value={String(p.repeatEach)} onChange={(v) => player.set({ repeatEach: +v })} options={[['1', `Each ${unit} 1×`], ['3', '3×'], ['5', '5×']]} />
          <Choice label="Speed" value={String(p.speed)} onChange={(v) => player.set({ speed: +v })} options={[['0.75', 'Speed 0.75×'], ['1', '1×'], ['1.25', '1.25×']]} />
        </div>
      )}
    </div>
  )
}
