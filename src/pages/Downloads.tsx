import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { Icon } from '@/components/Icon'
import { SmallLoader } from '@/components/Loader'
import { Toggle } from '@/components/ui/toggle'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { SURAHS, UTHMANI } from '@/lib/quran'
import { canSave, edition, editionName, langName, reciterName, scriptName } from '@/lib/editions'
import { clearJob, download, estimate, readSaved, removeAudio, removeLeftovers, removePages, removeText, size, stopJob, useJob, type Plan, type Saved } from '@/lib/offline'
import { backupFile, restore, today, useStore } from '@/lib/store'
import { useSeo } from '@/lib/seo'

export function Downloads() {
  useSeo('Downloads and backup | Al-Quran', 'Save the Quran text, translations and recitation for offline reading, and back up your bookmarks.')
  const st = useStore((s) => s.settings)
  const job = useJob()
  const { hash } = useLocation()
  const [saved, setSaved] = useState<Saved | null>(null)
  const [what, setWhat] = useState('all')
  const [text, setText] = useState(true)
  const [audio, setAudio] = useState(false)
  const [ask, setAsk] = useState<{ plan: Plan; label: string; bytes: number | null } | null>(null)
  const [measuring, setMeasuring] = useState(false)
  const [gone, setGone] = useState<{ name: string; bytes: number; run: () => Promise<void> } | null>(null)
  const refresh = () => readSaved().then(setSaved).catch(() => setSaved({ text: [], audio: [], pages: { count: 0, bytes: 0 }, quran: 0, total: 0 }))

  const state = job?.state
  useEffect(() => {
    if (state !== 'run') refresh()
  }, [state])
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash, saved])

  const eds = [...new Set([UTHMANI, st.script, ...st.translations, ...(st.translit ? [st.translit] : []), ...(st.tafsir ? [st.tafsir] : [])])]
  const recitable = canSave(st.reciter)
  const where = what === 'all' ? 'Whole Quran' : SURAHS[+what - 1].en
  const prepare = async () => {
    const plan: Plan = { surah: what === 'all' ? 'all' : +what, eds: text ? eds : [], reciter: audio && recitable ? st.reciter : null }
    const label = `${where}: ${[text && 'text', plan.reciter && reciterName(st.reciter)].filter(Boolean).join(' and ')}`
    setMeasuring(true)
    const bytes = await estimate(plan).catch(() => null)
    setMeasuring(false)
    setAsk({ plan, label, bytes })
  }
  const other = saved ? Math.max(0, saved.total - saved.quran) : 0

  return (
    <div className="dn">
      <h1 className="h1">Downloads and backup</h1>
      <p className="sub">Everything here stays in this browser, on this device.</p>

      <section>
        {!saved ? <SmallLoader text="Checking this device" /> : (
          <>
            <h2 className="h3">{size(saved.total)} used on this device</h2>
            <div className="dn-bar"><i style={{ flex: other || 1, background: 'var(--indigo)' }} />{saved.quran > 0 && <i style={{ flex: saved.quran, background: 'var(--teal)' }} />}</div>
            <div className="dn-key"><span><i style={{ background: 'var(--indigo)' }} />The app, {size(other)}</span><span><i style={{ background: 'var(--teal)' }} />Saved Quran, {size(saved.quran)}</span></div>
          </>
        )}
        <Keep />
      </section>

      <section>
        <h2 className="h3">Download for offline</h2>
        <div className="dn-row">
          <Select value={what} onValueChange={setWhat}>
            <SelectTrigger className="h-11! w-[220px] rounded-xl bg-card font-semibold" aria-label="What to download"><SelectValue /></SelectTrigger>
            <SelectContent className="max-h-[420px]"><SelectItem value="all">Whole Quran</SelectItem>{SURAHS.map((s) => <SelectItem key={s.n} value={String(s.n)}>{s.n}. {s.en}</SelectItem>)}</SelectContent>
          </Select>
          <Toggle pressed={text} onPressedChange={setText}>Text</Toggle>
          <Toggle pressed={audio && recitable} onPressedChange={setAudio} disabled={!recitable}>Recitation</Toggle>
          <button className="btn" disabled={(!text && !(audio && recitable)) || measuring || state === 'run'} onClick={prepare}><Icon name="dl" size={18} /> {measuring ? 'Checking size…' : 'Download'}</button>
        </div>
        <p className="rs-hint">
          Text: {eds.map((e) => (edition(e)?.type === 'quran' ? `${scriptName(e)} Arabic` : editionName(edition(e)!))).join(', ')}.{' '}
          {recitable ? `Recitation: ${reciterName(st.reciter)}, ayah by ayah.` : `${reciterName(st.reciter)} can only be played online. Pick a reciter without “online only” in Reading settings to download.`} To change these, use Reading settings.
        </p>
        {job && (
          <div className="dn-job" role="status">
            <div><b>{job.label}</b><small>{job.state === 'run' ? `${Math.floor((job.done / job.total) * 100)}%, you can keep reading meanwhile` : job.state === 'done' ? 'Saved. It works offline now.' : job.state === 'stopped' ? 'Stopped. Download it again to carry on from here.' : `Couldn’t finish: ${job.msg} Download it again to carry on from here.`}</small></div>
            <progress max={job.total} value={job.done} aria-label="Download progress" />
            {job.state === 'run' ? <Button variant="outline" className="h-10 rounded-xl" onClick={stopJob}>Stop</Button> : (
              <>
                {job.state !== 'done' && <Button variant="outline" className="h-10 rounded-xl" onClick={() => removeLeftovers().then(() => (clearJob(), refresh()))}>Delete the unfinished part</Button>}
                <Button variant="ghost" className="h-10 rounded-xl" onClick={clearJob}>OK</Button>
              </>
            )}
          </div>
        )}
      </section>

      <section>
        <h2 className="h3">Saved on this device</h2>
        {saved && !saved.quran && <p className="rs-hint">Nothing saved yet. Any surah you open is saved here too.</p>}
        {saved?.audio.map((a) => (
          <Item key={a.id} name={`${reciterName(a.id)}, recitation`} bytes={a.bytes} sub={a.surahs.length === 114 ? 'Whole Quran' : a.surahs.length > 6 ? `${a.surahs.length} surahs` : a.surahs.map((s) => SURAHS[s - 1].en).join(', ')} onDelete={() => setGone({ name: `${reciterName(a.id)}’s recitation`, bytes: a.bytes, run: () => removeAudio(a.id, a.surahs) })}>
            {a.surahs.length > 1 && (
              <details>
                <summary>Delete one surah</summary>
                <div className="dn-chips">{a.surahs.map((s) => <button key={s} onClick={() => removeAudio(a.id, [s]).then(refresh)} aria-label={`Delete ${SURAHS[s - 1].en}`}>{SURAHS[s - 1].en} <Icon name="x" /></button>)}</div>
              </details>
            )}
          </Item>
        ))}
        {saved?.text.map((t) => {
          const e = edition(t.id)
          if (!e) return null
          const name = e.type === 'quran' ? `${scriptName(e.id)} Arabic text` : editionName(e)
          return <Item key={t.id} name={name} sub={`${e.type === 'quran' ? '' : `${langName(e.lang)} ${e.type}, `}${t.surahs === 114 ? 'whole Quran' : `${t.surahs} ${t.surahs === 1 ? 'surah' : 'surahs'}`}`} bytes={t.bytes} onDelete={() => setGone({ name, bytes: t.bytes, run: () => removeText(t.id) })} />
        })}
        {!!saved?.pages.bytes && <Item name="Pages you opened" sub={`${saved.pages.count} of 604 mushaf pages, with Bangla and English`} bytes={saved.pages.bytes} onDelete={() => setGone({ name: 'the pages you opened', bytes: saved.pages.bytes, run: removePages })} />}
      </section>

      <Backup />

      <Dialog open={!!ask} onOpenChange={(o) => !o && setAsk(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{ask?.bytes ? `Download about ${size(ask.bytes)}?` : 'Start the download?'}</DialogTitle>
            <DialogDescription>{ask?.label}. {ask?.bytes ? 'Anything already saved is skipped.' : 'The size couldn’t be checked right now.'} {ask && ask.plan.surah === 'all' && ask.plan.reciter ? 'This is large and can take a long time, so use Wi-Fi and keep the app open.' : ''}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Not now</Button></DialogClose>
            <DialogClose asChild><Button onClick={() => ask && download(ask.plan, ask.label)}>Download</Button></DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!gone} onOpenChange={(o) => !o && setGone(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete {gone?.name}?</DialogTitle><DialogDescription>This frees {size(gone?.bytes ?? 0)}. You can download it again any time.</DialogDescription></DialogHeader>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Keep it</Button></DialogClose>
            <DialogClose asChild><Button onClick={() => gone?.run().then(refresh)}>Delete</Button></DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Item({ name, sub, bytes, onDelete, children }: { name: string; sub: string; bytes: number; onDelete: () => void; children?: React.ReactNode }) {
  return (
    <div className="dn-it">
      <div className="rs-t"><b>{name}</b><small>{sub}</small>{children}</div>
      <small>{size(bytes)}</small>
      <button className="ib" onClick={onDelete} aria-label={`Delete ${name}`}><Icon name="del" size={18} /></button>
    </div>
  )
}

/** Browsers may clear saved data when space runs low, unless the site asks them not to. */
function Keep() {
  const [on, setOn] = useState<boolean | null>(null)
  const [no, setNo] = useState(false)
  useEffect(() => {
    navigator.storage?.persisted?.().then(setOn).catch(() => {})
  }, [])
  if (on === null) return null
  return (
    <div className="dn-keep">
      <div className="rs-t">
        <b>{on ? 'Your downloads are protected' : 'Keep my downloads'}</b>
        <small>{on ? 'The browser won’t clear them when space is low.' : no ? 'The browser said no for now. Add Al-Quran to your home screen, then try again.' : 'Ask the browser not to clear them when space is low.'}</small>
      </div>
      {on ? <span className="dn-ok"><Icon name="ok" /></span> : <Button variant="outline" className="h-11 rounded-xl bg-card font-bold" onClick={() => navigator.storage.persist().then((y) => (setOn(y), setNo(!y)))}>Protect them</Button>}
    </div>
  )
}

function Backup() {
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const save = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([backupFile()], { type: 'application/json' }))
    a.download = `al-quran-backup-${today()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
    setMsg('Backup saved to your downloads folder.')
  }
  const open = async (f?: File) => {
    if (!f) return
    try {
      const r = restore(await f.text())
      setMsg(`Restored: ${r.bookmarks} bookmarks, ${r.pages} pages read and your settings.`)
    } catch (e) {
      setMsg((e as Error).message)
    }
    if (file.current) file.current.value = ''
  }
  return (
    <section id="backup">
      <h2 className="h3">Backup</h2>
      <p className="rs-hint">A small file with your bookmarks, progress and settings. Use it to move to another phone or browser. Restoring adds to what is already here.</p>
      <div className="dn-row">
        <Button variant="outline" className="h-11 rounded-xl bg-card font-bold" onClick={save}><Icon name="dl" size={16} /> Save backup file</Button>
        <Button variant="outline" className="h-11 rounded-xl bg-card font-bold" onClick={() => file.current?.click()}>Restore from file</Button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => open(e.target.files?.[0])} aria-label="Backup file" />
      </div>
      {msg && <p role="status" style={{ fontWeight: 700, fontSize: 14, margin: '10px 0 0' }}>{msg}</p>}
    </section>
  )
}
