import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Icon } from '@/components/Icon'
import { Stitch } from '@/components/Stitch'
import { Input } from '@/components/ui/input'
import { SmallLoader } from '@/components/Loader'
import { SearchIn } from '@/components/SearchIn'
import { SURAHS, JUZ_START, HIZB_START, MANZIL_START, PAGE_START, RUKU_START, SAJDAS, loadRange, parseQuery, pageOf } from '@/lib/quran'
import { edition, editionForWord } from '@/lib/editions'
import { DAILY, HADITHS, LINKS } from '@/data/daily'
import { useStore, streak, today } from '@/lib/store'
import { useSeo } from '@/lib/seo'

type Tab = 'surah' | 'juz' | 'page' | 'hizb' | 'manzil' | 'ruku' | 'sajda'
const TABS: [Tab, string, number][] = [['surah', 'Surah', 114], ['juz', 'Juz', 30], ['page', 'Pages', 604], ['hizb', 'Hizb', 60], ['manzil', 'Manzil', 7], ['ruku', 'Ruku', 556], ['sajda', 'Sajda', 15]]
const place = ([s, a]: readonly [number, number, ...unknown[]]) => `${SURAHS[s - 1].en} ${s}:${a}`
const dayNo = () => Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 864e5)

export function Home() {
  useSeo('Al-Quran — Read, listen & share the Quran in Bangla and English', 'Read the full Quran with Bangla and English translation, listen with word-by-word follow along, and share any ayah as a beautiful card. Free, no ads, works offline.')
  const last = useStore((s) => s.last)
  const days = useStore((s) => s.days)
  const pages = useStore((s) => s.pagesRead)
  const [tab, setTab] = useState<Tab>('surah')
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const mine = useStore((s) => s.settings.translations)
  const first = mine[0] ?? 'en.sahih'
  const [picked, setEd] = useState<string | null>(null)
  const ed = picked ?? editionForWord(q, mine)
  const [turn, setTurn] = useState(dayNo)
  const [ds, da] = DAILY[turn % DAILY.length]
  const [daily, setDaily] = useState<{ ar: string; tr: string; s: number; a: number; bad?: boolean } | null>(null)
  const [hadith, source] = HADITHS[turn % HADITHS.length]
  useEffect(() => {
    let live = true
    loadRange(ds, da, da, [first])
      .then(([x]) => live && setDaily({ ar: x.ar, tr: x.tr[first], s: ds, a: da }))
      .catch(() => live && setDaily({ ar: '', tr: '', s: ds, a: da, bad: true }))
    return () => {
      live = false
    }
  }, [ds, da, first])

  const go = (e: React.FormEvent) => {
    e.preventDefault()
    const hit = parseQuery(q)
    if (hit) nav(hit.a ? `/surah/${hit.s}#${hit.a}` : `/surah/${hit.s}`)
    else if (q.trim()) nav(`/search?q=${encodeURIComponent(q.trim())}${picked ? `&in=${picked}` : ''}`)
  }
  const pct = Math.round((pages.length / 604) * 100)
  const lastSurah = last ? SURAHS[last.s - 1] : null

  return (
    <>
      <div className="topbar" style={{ marginBottom: 10 }}>
        <div>
          <h1 className="h1">As-salamu alaykum</h1>
          <span className="sub" style={{ display: 'block' }}>{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        </div>
      </div>
      <form onSubmit={go} className="findrow" role="search">
        <div className="findbox"><span><Icon name="search" /></span>
        <Input className="h-[52px] rounded-2xl bg-card pl-12 text-[15.5px] border-[var(--indigo)] border-[1.5px]" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Surah name, 2:255, or any word" aria-label="Search the Quran" /></div>
        <SearchIn value={ed} onChange={setEd} className="h-[52px]! w-[210px] rounded-2xl bg-card font-semibold" />
        <button className="btn" style={{ minHeight: 52 }}>Search</button>
      </form>

      <div className="homerow">
      <div className="homecol">
      <Stitch className="panel resume">
        <div style={{ minWidth: 180 }}>
          <span className="lbl">{lastSurah ? 'Continue reading' : 'Start reading'}</span>
          <div style={{ fontSize: 17, fontWeight: 800, marginTop: 2 }}>{lastSurah ? `${lastSurah.en} · ayah ${last!.a}` : 'Al-Fatiha'}</div>
          <div className="sub" style={{ marginTop: 0 }}>{lastSurah ? `Page ${pageOf(last!.s, last!.a)}` : 'The Opening · 7 ayahs'}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <Link className="btn red" to={last ? `/surah/${last.s}#${last.a}` : '/surah/1'}>Continue</Link>
            <Link className="btn ghost" to={last ? `/page/${pageOf(last.s, last.a)}` : '/page/1'} aria-label="Open in mushaf"><Icon name="book" /></Link>
          </div>
        </div>
        <span className="q" style={{ fontSize: 44, color: 'var(--red)', lineHeight: 2, marginLeft: 'auto' }}>{lastSurah ? lastSurah.ar.replace(/^سُورَةُ\s*/, '') : 'الفاتحة'}</span>
      </Stitch>
      <div className="minis">
        <div className="mini"><b>{streak(days)}</b><small>days in a row</small><div className="tilestrip" /></div>
        <div className="mini"><b>{pct}%</b><small>of this khatam</small><div className="tilestrip" /></div>
        <div className="mini"><b>{days[today()] ?? 0}</b><small>ayahs today</small><div className="tilestrip" /></div>
      </div>
      <section>
        <h2 className="h3">Quick links</h2>
        <div className="ql">{LINKS.map(([n, to]) => <Link key={n} to={to}>{n}</Link>)}</div>
      </section>
      </div>

      <div className="daily">
        <div className="dailyh">
          <h2 className="h3">Ayah of the day</h2>
          <button onClick={() => setTurn(turn + 1)}>Another ayah</button>
        </div>
        {!daily ? <SmallLoader text="Opening today’s ayah" /> : daily.bad ? <p>Could not load it. Check your connection, then press “Another ayah”.</p> : (
          <>
            <div className="q">{daily.ar}</div>
            <p className={edition(first)?.lang === 'bn' ? 'bns' : ''} dir={edition(first)?.rtl ? 'rtl' : undefined}>{daily.tr}</p>
            <div className="dailyh">
              <Link to={`/surah/${daily.s}#${daily.a}`}>{SURAHS[daily.s - 1].en} {daily.s}:{daily.a}</Link>
              <Link className="dbtn" to={`/cards?s=${daily.s}&a=${daily.a}`}><Icon name="card" size={16} /> Share as card</Link>
            </div>
          </>
        )}
        <hr />
        <h2 className="h3">Today’s hadith</h2>
        <p>“{hadith}”</p>
        <small>{source}</small>
      </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Browse the Quran by">
        {TABS.map(([k, n, c]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{n}<sup>{c}</sup></button>)}
      </div>
      {tab === 'surah' ? (
        <div className="slist">
          {SURAHS.map((s) => (
            <Link key={s.n} to={`/surah/${s.n}`} className="srow">
              <span className="n"><span>{s.n}</span></span>
              <span>
                <b>{s.en}</b>
                <small>{s.meaning} · {s.ayahs}</small>
              </span>
              <span className="q">{s.ar.replace(/^سُورَةُ\s*/, '')}</span>
              {last?.s === s.n && <i className="rd" style={{ width: `${(last.a / s.ayahs) * 100}%` }} />}
            </Link>
          ))}
        </div>
      ) : tab === 'juz' ? (
        <div className="grid30">{JUZ_START.map((p, i) => <Go key={i} n={i + 1} to={`/juz/${i + 1}`} name={`Juz ${i + 1}`} sub={`from ${place(p)}`} />)}</div>
      ) : tab === 'page' ? (
        <div className="nums">{PAGE_START.map((p, i) => <Link key={i} to={`/page/${i + 1}`} title={place(p)}>{i + 1}</Link>)}</div>
      ) : tab === 'hizb' ? (
        <div className="grid30">
          {Array.from({ length: 60 }, (_, h) => (
            <div key={h} className="srow hz">
              <span className="n"><span>{h + 1}</span></span>
              <span>
                <b>Hizb {h + 1}</b><small>from {place(HIZB_START[h * 4])}</small>
                <span className="hq">{['Start', '¼', '½', '¾'].map((x, k) => <Link key={x} to={`/hizb/${h * 4 + k + 1}`} title={place(HIZB_START[h * 4 + k])} aria-label={`Hizb ${h + 1}, ${['start', 'second quarter', 'third quarter', 'last quarter'][k]}`}>{x}</Link>)}</span>
              </span>
            </div>
          ))}
        </div>
      ) : tab === 'manzil' ? (
        <div className="grid30">{MANZIL_START.map((p, i) => <Go key={i} n={i + 1} to={`/manzil/${i + 1}`} name={`Manzil ${i + 1}`} sub={`from ${place(p)}`} />)}</div>
      ) : tab === 'ruku' ? (
        <div>
          {SURAHS.map((s) => (
            <div key={s.n} className="rk">
              <Link to={`/surah/${s.n}`}>{s.n}. {s.en}</Link>
              <div className="nums">{RUKU_START.map((p, i) => [p, i + 1] as const).filter(([p]) => p[0] === s.n).map(([p, no], k) => <Link key={no} to={`/ruku/${no}`} title={`from ayah ${p[1]}`} aria-label={`${s.en}, ruku ${k + 1}`}>{k + 1}</Link>)}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid30">{SAJDAS.map((p, i) => <Go key={i} n={i + 1} to={`/surah/${p[0]}#${p[1]}`} name={place(p)} sub={p[2] ? 'Obligatory' : 'Recommended'} />)}</div>
      )}
    </>
  )
}
const Go = ({ n, to, name, sub }: { n: number; to: string; name: string; sub: string }) => (
  <Link to={to} className="srow"><span className="n"><span>{n}</span></span><span><b>{name}</b><small>{sub}</small></span></Link>
)
