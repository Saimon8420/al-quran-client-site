import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Choice } from '@/components/Choice'
import { Icon } from '@/components/Icon'
import { Khatam } from '@/components/Khatam'
import { Corners, Star } from '@/components/ListRow'
import { Resume } from '@/components/Resume'
import { SettingsSheet } from '@/components/ReadingSettings'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { edition, editionName, reciterName, scriptName } from '@/lib/editions'
import { loadRange, pageOf, place } from '@/lib/quran'
import { dayKey, setSettings, streak, today, toggleBookmark, update, useStore } from '@/lib/store'
import { useSeo } from '@/lib/seo'

export function MyQuran() {
  useSeo('My Quran — progress, bookmarks & settings | Al-Quran', 'Your khatam progress, reading streak and bookmarks, saved only on this device.')
  const read = useStore((s) => s.pagesRead)
  const last = useStore((s) => s.last)
  const n = read.length
  return (
    <>
      <h1 className="h1" style={{ marginBottom: 18 }}>My Quran</h1>
      <div className="two myq">
        <div className="colx">
          <div className="leaf">
            <Corners />
            <div className="kh">
              <div>
                <h2>{n === 604 ? 'Khatam complete' : n ? `${Math.max(1, Math.floor(n / 6.04))}% of this khatam` : 'Your khatam starts here'}</h2>
                <p>{n === 604 ? 'Alhamdulillah, you have read all 604 pages.' : n ? `${n} of 604 pages read. Each flower is a juz, and each petal is one page.` : 'Each flower is a juz, and each petal is one page. Read a page and its petal fills with colour.'}</p>
              </div>
              {n > 0 && <NewKhatam />}
            </div>
            <Khatam read={read} here={last ? pageOf(last.s, last.a) : 0} />
          </div>
          <Bookmarks />
        </div>
        <div className="side2">
          <Resume />
          <Goal left={604 - n} />
          <Days />
          <Style />
        </div>
      </div>
    </>
  )
}

function NewKhatam() {
  return (
    <Dialog>
      <DialogTrigger asChild><button className="lk">Start a new khatam</button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Start a new khatam?</DialogTitle><DialogDescription>Your page progress and finish date are cleared. Bookmarks and your reading days stay.</DialogDescription></DialogHeader>
        <DialogFooter>
          <DialogClose asChild><Button variant="outline">Keep going</Button></DialogClose>
          <DialogClose asChild><Button onClick={() => update((s) => ({ ...s, pagesRead: [], goal: null }))}>Start new khatam</Button></DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Turns a finish date into pages a day. Recounted daily, so a missed day is spread over the rest. */
function Goal({ left }: { left: number }) {
  const goal = useStore((s) => s.goal)
  const pick = (v: string) => {
    const d = new Date()
    d.setDate(d.getDate() + +v * 30)
    update((s) => ({ ...s, goal: +v ? { months: +v, end: dayKey(d) } : null }))
  }
  const end = goal ? new Date(`${goal.end}T00:00`) : null
  const days = end ? Math.round((end.getTime() - new Date(`${today()}T00:00`).getTime()) / 864e5) : 0
  const per = Math.ceil(left / Math.max(1, days))
  const pages = (n: number) => `${n} ${n === 1 ? 'page' : 'pages'}`
  return (
    <section className="panel goal">
      <h2 className="h2x">Finish by</h2>
      <Choice label="Finish this khatam in" value={String(goal?.months ?? 0)} onChange={pick} options={[['0', 'No goal'], ['1', '1 month'], ['2', '2 months'], ['3', '3 months']]} />
      {!left ? <><b>Finished</b><p>Start a new khatam whenever you are ready.</p></>
        : !end ? <><b>{pages(left)} left</b><p>Read at your own pace, or pick a goal to see how much to read each day.</p></>
        : days < 1 ? <><b>{pages(left)} left</b><p>Your finish date has come. Choose “No goal”, then a new time, to keep going.</p></>
        : <><b>{pages(per)} a day</b><p>{per > 5 ? `That is about ${Math.ceil(per / 5)} after each prayer. ` : ''}{pages(left)} left, done by {end.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}.</p></>}
    </section>
  )
}

function Days() {
  const days = useStore((s) => s.days)
  const now = new Date()
  const weekday = (now.getDay() + 6) % 7 // Monday first
  const cells = Array.from({ length: 35 }, (_, i) => {
    const d = new Date(now)
    d.setDate(now.getDate() - 28 - weekday + i)
    return { d, k: dayKey(d), n: days[dayKey(d)] ?? 0, ahead: i > 28 + weekday }
  })
  const run = streak(days), total = cells.reduce((t, c) => t + c.n, 0)
  return (
    <section className="panel">
      <h2 className="h2x">Days you read</h2>
      <div className="dys">
        <div className="cal" role="img" aria-label={`You read on ${cells.filter((c) => c.n).length} days in the last 5 weeks`}>
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => <span key={i}>{x}</span>)}
          {cells.map((c) => (
            <span key={c.k} className={[c.ahead ? 'no' : c.n >= 20 ? 'l2' : c.n ? 'l1' : '', c.k === today() ? 'td' : ''].join(' ').trim() || undefined} title={c.ahead ? undefined : `${c.d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}: ${c.n} ${c.n === 1 ? 'ayah' : 'ayahs'}`}><Star /></span>
          ))}
        </div>
        <dl>
          <div><dd>{run}</dd><dt>{run === 1 ? 'day' : 'days'} in a row</dt></div>
          <div><dd>{(days[today()] ?? 0).toLocaleString('en')}</dd><dt>ayahs today</dt></div>
          <div><dd>{total.toLocaleString('en')}</dd><dt>ayahs in 5 weeks</dt></div>
        </dl>
      </div>
    </section>
  )
}

const FIRST: [number, number][] = [[2, 255], [94, 5], [39, 53], [2, 286]]
function Bookmarks() {
  const marks = useStore((s) => s.bookmarks)
  return (
    <section className="sec">
      <div className="hd">
        <h2 className="h2x">{marks.length ? 'Bookmarks' : 'Good ayahs to keep first'}</h2>
        <span className="muted">{marks.length ? `${marks.length} saved` : 'You have no bookmarks yet. Save one of these, or tap the bookmark on any ayah.'}</span>
      </div>
      <div className="bk">
        {marks.length ? marks.map((b) => <Mark key={`${b.s}-${b.a}`} s={b.s} a={b.a} saved />) : FIRST.map(([s, a]) => <Mark key={`${s}-${a}`} s={s} a={a} />)}
      </div>
    </section>
  )
}

/** A bookmark with its ayah. The text is fetched when the row comes near the screen. */
function Mark({ s, a, saved = false }: { s: number; a: number; saved?: boolean }) {
  const first = useStore((x) => x.settings.translations[0])
  const row = useRef<HTMLElement>(null)
  const [near, setNear] = useState(false)
  const [text, setText] = useState<{ ar: string; tr: string } | null | 'bad'>(null)
  useEffect(() => {
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && (setNear(true), io.disconnect()), { rootMargin: '300px' })
    io.observe(row.current!)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (!near) return
    let live = true
    loadRange(s, a, a, first ? [first] : [])
      .then(([x]) => live && setText({ ar: x.ar, tr: first ? x.tr[first] : '' }))
      .catch(() => live && setText('bad'))
    return () => {
      live = false
    }
  }, [near, s, a, first])
  const e = first ? edition(first) : undefined
  return (
    <article ref={row}>
      <Link to={`/surah/${s}#${a}`} className="tx">
        {text === 'bad' ? <p>The text couldn’t load. Check your connection.</p> : !text ? <div className="gh" aria-hidden><i style={{ width: '88%' }} /><i style={{ width: '60%' }} /></div> : (
          <>
            <div className="q ar" lang="ar">{text.ar}</div>
            {text.tr && <p className={e?.lang === 'bn' ? 'bns' : undefined} dir={e?.rtl ? 'rtl' : undefined}>{text.tr}</p>}
          </>
        )}
      </Link>
      <div className="ft">
        <Link to={`/surah/${s}#${a}`}>{place([s, a])}</Link>
        {saved ? (
          <>
            <Link className="ib" to={`/cards?s=${s}&a=${a}`} aria-label={`Make a card of ${place([s, a])}`}><Icon name="card" size={18} /></Link>
            <button className="ib" onClick={() => toggleBookmark(s, a)} aria-label={`Remove bookmark ${place([s, a])}`}><Icon name="x" size={18} /></button>
          </>
        ) : <button className="lk" onClick={() => toggleBookmark(s, a)} aria-label={`Save ${place([s, a])}`}><Icon name="mark" size={17} /> Save</button>}
      </div>
    </article>
  )
}

function Style() {
  const st = useStore((s) => s.settings)
  const [open, setOpen] = useState(false)
  const dark = st.theme === 'dark'
  return (
    <section className="panel style">
      <h2 className="h2x">Your reading style</h2>
      <p>{st.font}{st.bold ? ' bold' : ''}, {scriptName(st.script)} text. {st.translations.length ? st.translations.map((e) => editionName(edition(e)!)).join(', ') : 'Arabic only'}. Reciter: {reciterName(st.fullReciter ?? st.reciter)}.</p>
      <div className="r2">
        <Button variant="outline" className="h-11 rounded-xl bg-card font-bold" onClick={() => setOpen(true)}><Icon name="aa" size={16} /> Change</Button>
        <Button variant="outline" className="h-11 rounded-xl bg-card font-bold" onClick={() => setSettings({ theme: dark ? 'light' : 'dark' })}><Icon name={dark ? 'sun' : 'moon'} size={16} /> {dark ? 'Light' : 'Dark'} mode</Button>
        <Button asChild variant="outline" className="h-11 rounded-xl bg-card font-bold"><Link to="/downloads#backup"><Icon name="dl" size={16} /> Back up my Quran</Link></Button>
      </div>
      <SettingsSheet open={open} onClose={() => setOpen(false)} />
    </section>
  )
}
