import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Icon } from '@/components/Icon'
import { ListRow } from '@/components/ListRow'
import { Stitch } from '@/components/Stitch'
import { Input } from '@/components/ui/input'
import { SmallLoader } from '@/components/Loader'
import { SearchIn } from '@/components/SearchIn'
import { SettingsSheet } from '@/components/ReadingSettings'
import { edition, editionForWord, editionName, reciterName, scriptName } from '@/lib/editions'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, DialogClose } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { SURAHS, JUZ_START, surahAr, search, parseQuery, pageOf, type Hit } from '@/lib/quran'
import { useStore, setSettings, toggleBookmark, update, streak } from '@/lib/store'
import { useSeo } from '@/lib/seo'

export function SearchPage() {
  const [sp, setSp] = useSearchParams()
  const q = sp.get('q') ?? ''
  const mine = useStore((s) => s.settings.translations)
  const ed = sp.get('in') && edition(sp.get('in')!) ? sp.get('in')! : editionForWord(q, mine)
  const [hits, setHits] = useState<Hit[] | null>(null)
  const [err, setErr] = useState('')
  const nav = useNavigate()
  useSeo(q ? `“${q}” in the Quran | Al-Quran` : 'Search the Quran | Al-Quran', 'Search every ayah of the Quran by word in 48 languages, or jump to a surah or ayah like 2:255.')
  const direct = q ? parseQuery(q) : null
  const surahHits = q.length > 1 ? SURAHS.filter((s) => `${s.en} ${s.meaning}`.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : []
  useEffect(() => {
    if (q.trim().length < 2 || /^\d/.test(q)) return setHits(null)
    let live = true
    setHits(null)
    setErr('')
    search(q.trim(), ed).then((h) => live && setHits(h)).catch((e) => live && setErr(e.message))
    return () => {
      live = false
    }
  }, [q, ed])
  const hl = (t: string) => {
    const i = t.toLowerCase().indexOf(q.toLowerCase())
    return i < 0 ? t : <>{t.slice(0, i)}<mark style={{ background: '#f3cf7a', borderRadius: 3 }}>{t.slice(i, i + q.length)}</mark>{t.slice(i + q.length)}</>
  }
  return (
    <>
      <h1 className="h1" style={{ marginBottom: 12 }}>Search</h1>
      <form onSubmit={(e) => (e.preventDefault(), setSp({ q: (e.currentTarget.elements.namedItem('q') as HTMLInputElement).value, ...(sp.get('in') ? { in: ed } : {}) }))} style={{ position: 'relative' }} role="search">
        <span style={{ position: 'absolute', left: 16, top: 16, color: 'var(--ink3)' }}><Icon name="search" /></span>
        <Input name="q" className="h-[52px] rounded-2xl bg-card pl-12 text-[15.5px] border-[var(--indigo)] border-[1.5px]" defaultValue={q} key={q} placeholder="mercy, ধৈর্য, Al-Kahf, 2:255" aria-label="Search the Quran" autoFocus />
      </form>
      <SearchIn value={ed} onChange={(v) => setSp({ q, in: v })} className="my-3 h-11! w-[280px] max-w-full rounded-xl bg-card font-semibold" />
      {direct?.a && (
        <button className="btn" onClick={() => nav(`/surah/${direct.s}#${direct.a}`)}>Go to {SURAHS[direct.s - 1].en} {direct.s}:{direct.a}</button>
      )}
      {surahHits.length > 0 && (
        <div className="slist" style={{ margin: '10px 0 18px' }}>
          {surahHits.map((s) => (
            <ListRow key={s.n} n={s.n} to={`/surah/${s.n}`} name={s.en} sub={`${s.meaning}, ${s.ayahs} ayahs`} ar={surahAr(s.n)} />
          ))}
        </div>
      )}
      {err && <p>{err}</p>}
      {q && !direct?.a && hits === null && !err && q.length > 1 && !/^\d/.test(q) && <SmallLoader text="Searching" />}
      {hits && <p className="muted" style={{ fontSize: 13 }}>{hits.length ? `${hits.length} ayahs` : 'No ayahs match that word. Try another spelling, or choose another translation above.'}</p>}
      {hits?.slice(0, 200).map((h) => (
        <Link key={`${h.s}-${h.n}`} to={`/surah/${h.s}#${h.n}`} style={{ display: 'block', padding: '12px 0', borderBottom: '1px dashed var(--rule)' }}>
          <b style={{ color: 'var(--red)', fontSize: 12.5 }}>{SURAHS[h.s - 1].en} {h.s}:{h.n}</b>
          <p className={ed === 'quran-simple-clean' ? 'q' : ed.startsWith('bn') ? 'bns' : ''} dir={edition(ed)?.rtl ? 'rtl' : undefined} style={{ margin: '4px 0 0', lineHeight: 1.6 }}>{hl(h.text)}</p>
        </Link>
      ))}
    </>
  )
}

export function MyQuran() {
  useSeo('My Quran — progress, bookmarks & settings | Al-Quran', 'Your khatam progress, reading streak and bookmarks, saved only on this device.')
  const st = useStore((s) => s)
  const pct = Math.round((st.pagesRead.length / 604) * 100)
  const juzDone = JUZ_START.map((_, i) => {
    const from = pageOf(...JUZ_START[i]), to = i < 29 ? pageOf(...JUZ_START[i + 1]) - 1 : 604
    const have = st.pagesRead.filter((p) => p >= from && p <= to).length
    return have / (to - from + 1)
  })
  const week = [...Array(7)].map((_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    const k = d.toISOString().slice(0, 10)
    return { k, n: st.days[k] ?? 0, l: d.toLocaleDateString('en-GB', { weekday: 'short' }).slice(0, 2) }
  })
  const max = Math.max(10, ...week.map((w) => w.n))
  const [showSet, setShowSet] = useState(false)
  return (
    <>
      <h1 className="h1" style={{ marginBottom: 14 }}>My Quran</h1>
      <div className="panel" style={{ background: 'var(--indigo)', color: '#fff', display: 'flex', gap: 18, alignItems: 'center' }}>
        <svg width="92" height="92" viewBox="0 0 36 36" style={{ transform: 'rotate(-90deg)', flex: 'none' }} aria-hidden>
          <circle cx="18" cy="18" r="15.5" fill="none" stroke="#ffffff33" strokeWidth="3.4" />
          <circle cx="18" cy="18" r="15.5" fill="none" stroke="#f3cf7a" strokeWidth="3.4" strokeLinecap="round" strokeDasharray={`${pct * 0.974} 100`} />
        </svg>
        <div>
          <div className="disp" style={{ fontSize: 30 }}>{pct}% of this khatam</div>
          <div style={{ opacity: 0.85, fontSize: 13.5 }}>{st.pagesRead.length} of 604 pages · {streak(st.days)}-day streak</div>
          {st.pagesRead.length > 0 && (
            <Dialog>
              <DialogTrigger asChild><button className="btn sm" style={{ marginTop: 10, background: '#ffffff22' }}>Start a new khatam</button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Start a new khatam?</DialogTitle><DialogDescription>Your page progress goes back to zero. Bookmarks and your streak stay.</DialogDescription></DialogHeader>
                <DialogFooter>
                  <DialogClose asChild><Button variant="outline">Keep going</Button></DialogClose>
                  <DialogClose asChild><Button onClick={() => update((s) => ({ ...s, pagesRead: [] }))}>Start new khatam</Button></DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>
      <div className="juzmap" aria-label="Progress by juz">
        {juzDone.map((f, i) => (
          <Link key={i} to={`/juz/${i + 1}`} className={f >= 1 ? 'd' : f > 0 ? 'p' : ''} style={{ ['--pc' as string]: `${Math.round(f * 100)}%` }} title={`Juz ${i + 1}: ${Math.round(f * 100)}%`}>{i + 1}</Link>
        ))}
      </div>
      <div className="panel" style={{ marginTop: 14 }}>
        <span className="lbl">This week · ayahs read</span>
        <div style={{ display: 'flex', gap: 6, marginTop: 10, alignItems: 'flex-end', height: 80 }}>
          {week.map((w) => (
            <div key={w.k} style={{ flex: 1, textAlign: 'center', fontSize: 11, fontWeight: 700, color: 'var(--ink3)' }}>
              <div style={{ height: 56, background: 'var(--paper2)', borderRadius: 8, position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${(w.n / max) * 100}%`, background: 'var(--red)', borderRadius: 8 }} />
              </div>
              {w.l}
            </div>
          ))}
        </div>
      </div>
      <Stitch className="panel" style={{ marginTop: 14 }}>
        <span className="lbl">Bookmarks</span>
        {st.bookmarks.length === 0 && <p className="muted" style={{ margin: '8px 0 0' }}>Tap the bookmark on any ayah to keep it here.</p>}
        {st.bookmarks.map((b) => (
          <div key={`${b.s}-${b.a}`} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderTop: '1px dashed var(--rule)' }}>
            <Icon name="mark" fill />
            <Link to={`/surah/${b.s}#${b.a}`} style={{ flex: 1 }}><b>{SURAHS[b.s - 1].en} {b.s}:{b.a}</b></Link>
            <Link className="ib" to={`/cards?s=${b.s}&a=${b.a}`} aria-label="Make a card"><Icon name="card" size={18} /></Link>
            <button className="ib" onClick={() => toggleBookmark(b.s, b.a)} aria-label="Remove bookmark"><Icon name="x" size={18} /></button>
          </div>
        ))}
      </Stitch>
      <div className="panel" style={{ marginTop: 14 }}>
        <span className="lbl">Reading settings</span>
        <p style={{ margin: '6px 0 12px', fontSize: 14, lineHeight: 1.6 }}>
          {scriptName(st.settings.script)} text in {st.settings.font}{st.settings.bold ? ' bold' : ''}. {st.settings.translations.length ? st.settings.translations.map((e) => editionName(edition(e)!)).join(', ') : 'Arabic only'}. Reciter: {reciterName(st.settings.fullReciter ?? st.settings.reciter)}.
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button variant="outline" className="h-11 rounded-xl bg-card font-bold" onClick={() => setShowSet(true)}><Icon name="aa" size={16} /> Change</Button>
          <Button variant="outline" className="h-11 rounded-xl bg-card font-bold" onClick={() => setSettings({ theme: st.settings.theme === 'dark' ? 'light' : 'dark' })}>
            <Icon name={st.settings.theme === 'dark' ? 'sun' : 'moon'} size={16} /> {st.settings.theme === 'dark' ? 'Light' : 'Dark'} mode
          </Button>
        </div>
        <SettingsSheet open={showSet} onClose={() => setShowSet(false)} />
      </div>
      <p className="muted" style={{ fontSize: 13, marginTop: 14 }}>Everything here is saved only in this browser. To move it to another device, <Link to="/downloads#backup" style={{ textDecoration: 'underline' }}>save a backup file</Link>.</p>
    </>
  )
}

export function NotFound() {
  useSeo('Page not found | Al-Quran')
  return (
    <div className="panel" style={{ textAlign: 'center', marginTop: 30 }}>
      <h1 className="h1">This page doesn’t exist</h1>
      <p className="muted">Go back home, or open a surah from the list.</p>
      <Link className="btn red" to="/">Go home</Link>
    </div>
  )
}
