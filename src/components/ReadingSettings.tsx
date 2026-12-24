import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon'
import { Choice } from './Choice'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { byLanguage, canSave, edition, editionName, FONT_GROUPS, FULL_RECITERS, HELPS, langName, RECITERS, reciterName, SCRIPTS, surahAudio, ayahAudio, TAFSIRS, TRANSLATIONS, TRANSLITERATIONS, type Recitation, type TextEdition } from '@/lib/editions'
import { setSettings, useStore } from '@/lib/store'
import { player } from '@/lib/player'

export type SettingsTab = 'arabic' | 'translations' | 'tafsir' | 'reciter'
const TABS: [SettingsTab, string][] = [['arabic', 'Arabic'], ['translations', 'Translations'], ['tafsir', 'Tafsir'], ['reciter', 'Reciter']]

function Row({ on, title, sub, onClick, many = false, children }: { on: boolean; title: string; sub?: string; onClick: () => void; many?: boolean; children?: ReactNode }) {
  return (
    <button type="button" role={many ? 'checkbox' : 'radio'} aria-checked={on} className={`rs-r${on ? ' on' : ''}`} onClick={onClick}>
      <span className={`rs-ck${many ? ' sq' : ''}`}><Icon name="ok" /></span>
      <span className="rs-t"><b>{title}</b>{sub && <small>{sub}</small>}</span>
      {children}
    </button>
  )
}
const matches = (e: { id: string; en: string; name?: string; lang: string }, q: string) => `${e.en} ${e.name ?? ''} ${langName(e.lang)} ${e.id}`.toLowerCase().includes(q.trim().toLowerCase())

function Groups<T extends { id: string; en: string; name?: string; lang: string }>({ list, q, row }: { list: T[]; q: string; row: (e: T) => ReactNode }) {
  const groups = byLanguage(list.filter((e) => matches(e, q)))
  if (!groups.length) return <p className="rs-hint">Nothing matches. Try a language, like “Urdu”, or a name.</p>
  return groups.map(([lang, items]) => (
    <div key={lang}>
      <div className="rs-g">{lang} ({items.length})</div>
      {items.map(row)}
    </div>
  ))
}

/** One font to choose, shown in its own letters. The font is only downloaded once its row is on screen. */
function FontRow({ f, about, on }: { f: string; about: string; on: boolean }) {
  const row = useRef<HTMLButtonElement>(null)
  const [seen, setSeen] = useState(on)
  useEffect(() => {
    const io = new IntersectionObserver((e) => {
      if (!e.some((x) => x.isIntersecting)) return
      setSeen(true)
      io.disconnect()
    })
    io.observe(row.current!)
    return () => io.disconnect()
  }, [])
  return (
    <button ref={row} type="button" role="radio" aria-checked={on} className={`rs-r rs-f${on ? ' on' : ''}`} onClick={() => setSettings({ font: f })}>
      <span className="rs-ck"><Icon name="ok" /></span>
      <span className="rs-t"><b>{f}</b><small>{about}</small></span>
      <span className="rs-smp" style={{ fontFamily: seen ? `'${f}'` : 'serif' }} lang="ar">وَقُل رَّبِّ زِدْنِى عِلْمًا</span>
    </button>
  )
}

function ArabicTab() {
  const st = useStore((s) => s.settings)
  return (
    <>
      <h3>Size</h3>
      <Slider min={22} max={60} step={1} value={[st.arabicSize]} onValueChange={([v]) => setSettings({ arabicSize: v })} aria-label="Arabic size" />
      <h3>Font</h3>
      <label className="rs-bold">
        <span className="rs-t"><b>Bold</b><small>Thicker letters, zabar, zer and pesh</small></span>
        <Switch checked={st.bold} onCheckedChange={(bold) => setSettings({ bold })} aria-label="Bold Arabic" />
      </label>
      <div role="radiogroup" aria-label="Font">
        {FONT_GROUPS.map(([group, fonts]) => (
          <div key={group}>
            <div className="rs-g">{group}</div>
            {fonts.map(([f, about]) => <FontRow key={f} f={f} about={about} on={st.font === f} />)}
          </div>
        ))}
      </div>
      {[['Text style', SCRIPTS], ['Reading help', HELPS]].map(([h, list]) => (
        <div key={h as string} role="radiogroup" aria-label={h as string}>
          <h3>{h as string}</h3>
          {(list as typeof SCRIPTS).map((s) => <Row key={s.id} on={st.script === s.id} title={s.label} sub={s.about} onClick={() => setSettings({ script: s.id })} />)}
        </div>
      ))}
    </>
  )
}

function TranslationsTab() {
  const { translations: on, translit } = useStore((s) => s.settings)
  const [q, setQ] = useState('')
  const set = (translations: string[]) => setSettings({ translations })
  const move = (i: number, d: number) => {
    const a = [...on]
    ;[a[i], a[i + d]] = [a[i + d], a[i]]
    set(a)
  }
  const sub = (e: TextEdition) => (e.name ? e.en : undefined)
  return (
    <>
      <h3>Showing now</h3>
      {!on.length && <p className="rs-hint">Arabic only. Pick a translation below.</p>}
      {on.map((id, i) => {
        const e = edition(id)!
        return (
          <div key={id} className="rs-r">
            <span className="rs-t"><b>{editionName(e)}</b><small>{langName(e.lang)}</small></span>
            <button className="ib" disabled={!i} onClick={() => move(i, -1)} aria-label={`Move ${e.en} up`}><Icon name="up" size={18} /></button>
            <button className="ib" disabled={i === on.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${e.en} down`}><Icon name="down" size={18} /></button>
            <button className="ib" onClick={() => set(on.filter((x) => x !== id))} aria-label={`Remove ${e.en}`}><Icon name="x" size={18} /></button>
          </div>
        )
      })}
      <div role="radiogroup" aria-label="Transliteration">
        <h3>Transliteration</h3>
        <Row on={!translit} title="Off" onClick={() => setSettings({ translit: null })} />
        {TRANSLITERATIONS.map((e) => <Row key={e.id} on={translit === e.id} title={e.id === 'quran-buck' ? 'Buckwalter' : langName(e.lang)} sub={e.id === 'quran-buck' ? 'Arabic typed with English keys' : e.en} onClick={() => setSettings({ translit: e.id })} />)}
      </div>
      <h3>All {TRANSLATIONS.length} translations, {new Set(TRANSLATIONS.map((e) => e.lang)).size} languages</h3>
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search language or translator" aria-label="Search translations" className="mb-2 h-11 rounded-xl bg-card" />
      <Groups list={TRANSLATIONS} q={q} row={(e) => <Row key={e.id} many on={on.includes(e.id)} title={e.name ?? e.en} sub={sub(e)} onClick={() => set(on.includes(e.id) ? on.filter((x) => x !== e.id) : [...on, e.id])} />} />
    </>
  )
}

function TafsirTab() {
  const tafsir = useStore((s) => s.settings.tafsir)
  return (
    <div role="radiogroup" aria-label="Tafsir">
      <h3>Tafsir</h3>
      <p className="rs-hint">Shown under each ayah. These are all the tafsirs the API has.</p>
      <Row on={!tafsir} title="Off" onClick={() => setSettings({ tafsir: null })} />
      <Groups list={TAFSIRS} q="" row={(e) => <Row key={e.id} on={tafsir === e.id} title={e.name ?? e.en} sub={e.name ? e.en : undefined} onClick={() => setSettings({ tafsir: e.id })} />} />
    </div>
  )
}

function ReciterTab() {
  const { reciter, fullReciter } = useStore((s) => s.settings)
  const [mode, setMode] = useState<'ayah' | 'full'>(fullReciter ? 'full' : 'ayah')
  const [q, setQ] = useState('')
  const [trying, setTrying] = useState('')
  const audio = useRef<HTMLAudioElement | null>(null)
  useEffect(() => () => audio.current?.pause(), [])
  const hear = (r: Recitation) => {
    const a = (audio.current ??= new Audio())
    if (trying === r.id) {
      a.pause()
      return setTrying('')
    }
    if (player.current()) player.toggle()
    a.src = r.full ? surahAudio(r.id, 1) : ayahAudio(r.id, 1)
    a.onended = a.onerror = () => setTrying('')
    a.play().catch(() => setTrying(''))
    setTrying(r.id)
  }
  const pick = (r: Recitation) => {
    setSettings(r.full ? { fullReciter: r.id } : { reciter: r.id, fullReciter: null })
    player.stop()
  }
  return (
    <>
      <Choice label="Kind of recitation" value={mode} onChange={setMode} options={[['ayah', `Ayah by ayah (${RECITERS.length})`], ['full', `Full surah (${FULL_RECITERS.length})`]]} />
      <p className="rs-hint" style={{ marginTop: 10 }}>
        {mode === 'ayah' ? 'Lights up each ayah as it plays. You can repeat, loop and slow down.' : 'One long recording for the whole surah. Ayahs can’t light up, because the recordings have no ayah timing. A single ayah still plays with your ayah-by-ayah reciter.'}
      </p>
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search reciter or language" aria-label="Search reciters" className="mb-2 h-11 rounded-xl bg-card" />
      <div role="radiogroup" aria-label="Reciter">
        <Groups
          key={mode}
          list={mode === 'ayah' ? RECITERS : FULL_RECITERS}
          q={q}
          row={(r) => (
            <div key={r.id} className="rs-try">
              <Row on={mode === 'ayah' ? !fullReciter && reciter === r.id : fullReciter === r.id} title={reciterName(r.id)} sub={`${r.kbps} kbps${canSave(r.id) ? '' : ', online only'}`} onClick={() => pick(r)} />
              <button className="ib" onClick={() => hear(r)} aria-label={`${trying === r.id ? 'Stop' : 'Hear'} ${r.en}`}><Icon name={trying === r.id ? 'pause' : 'play'} size={18} /></button>
            </div>
          )}
        />
      </div>
    </>
  )
}

/** All reading choices: sits beside the text on wide screens, and inside a sheet on phones. */
export function ReadingSettings({ onClose, start = 'arabic' }: { onClose?: () => void; start?: SettingsTab }) {
  const [tab, setTab] = useState<SettingsTab>(start)
  const pane = useRef<HTMLDivElement>(null)
  return (
    <div className="rs">
      <div className="rs-h">
        <h2>Reading settings</h2>
        {onClose && <button className="ib" onClick={onClose} aria-label="Close reading settings"><Icon name="x" /></button>}
      </div>
      <div className="rs-tabs" role="tablist" aria-label="Reading settings">
        {TABS.map(([k, n]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => (setTab(k), pane.current?.scrollTo(0, 0))}>{n}</button>
        ))}
      </div>
      <div className="rs-p" role="tabpanel" ref={pane}>
        {tab === 'arabic' ? <ArabicTab /> : tab === 'translations' ? <TranslationsTab /> : tab === 'tafsir' ? <TafsirTab /> : <ReciterTab />}
      </div>
    </div>
  )
}

export function SettingsSheet({ open, onClose, start }: { open: boolean; onClose: () => void; start?: SettingsTab }) {
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" aria-describedby={undefined} className="rs-sheet w-full gap-0 border-0 bg-[var(--card)] p-0 sm:max-w-[430px] [&>button]:hidden">
        <SheetTitle className="sr-only">Reading settings</SheetTitle>
        <ReadingSettings onClose={onClose} start={start} />
      </SheetContent>
    </Sheet>
  )
}
