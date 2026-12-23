import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Icon } from '@/components/Icon'
import { Stitch } from '@/components/Stitch'
import { Input } from '@/components/ui/input'
import { SURAHS, JUZ_START, loadRange, parseQuery, pageOf } from '@/lib/quran'
import { useStore, streak, today } from '@/lib/store'
import { useSeo } from '@/lib/seo'

// a short, well-known ayah for each day of the year (cycles)
const DAILY: [number, number][] = [[94, 5], [2, 286], [13, 28], [65, 3], [39, 53], [2, 152], [3, 139], [20, 114], [2, 186], [29, 69], [93, 5], [8, 46], [17, 82], [49, 13], [55, 13], [2, 45], [16, 97], [3, 8], [40, 60], [73, 8]]

export function Home() {
  useSeo('Al-Quran — Read, listen & share the Quran in Bangla and English', 'Read the full Quran with Bangla and English translation, listen with word-by-word follow along, and share any ayah as a beautiful card. Free, no ads, works offline.')
  const last = useStore((s) => s.last)
  const days = useStore((s) => s.days)
  const pages = useStore((s) => s.pagesRead)
  const [tab, setTab] = useState<'surah' | 'juz'>('surah')
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const [daily, setDaily] = useState<{ ar: string; bn: string; s: number; a: number } | null>(null)
  useEffect(() => {
    const doy = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 864e5)
    const [s, a] = DAILY[doy % DAILY.length]
    loadRange(s, a, a, ['bn.bengali']).then((r) => r[0] && setDaily({ ar: r[0].ar, bn: r[0].tr['bn.bengali'], s, a })).catch(() => {})
  }, [])

  const go = (e: React.FormEvent) => {
    e.preventDefault()
    const hit = parseQuery(q)
    if (hit) nav(hit.a ? `/surah/${hit.s}#${hit.a}` : `/surah/${hit.s}`)
    else if (q.trim()) nav(`/search?q=${encodeURIComponent(q.trim())}`)
  }
  const pct = Math.round((pages.length / 604) * 100)
  const lastSurah = last ? SURAHS[last.s - 1] : null

  return (
    <>
      <div className="topbar" style={{ marginBottom: 10, flexWrap: 'wrap' }}>
        <div>
          <h1 className="h1">As-salamu alaykum</h1>
          <span className="sub" style={{ display: 'block' }}>{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        </div>
      </div>
      <form onSubmit={go} style={{ position: 'relative', margin: '0 0 12px' }} role="search">
        <span style={{ position: 'absolute', left: 16, top: 16, color: 'var(--ink3)' }}><Icon name="search" /></span>
        <Input className="h-[52px] rounded-2xl bg-card pl-12 text-[15.5px] border-[var(--indigo)] border-[1.5px]" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Surah name, 2:255, or any word" aria-label="Search the Quran" />
      </form>

      <div className="homerow">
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
      <div>
      <div className="minis">
        <div className="mini"><b>{streak(days)}</b><small>days in a row</small><div className="tilestrip" /></div>
        <div className="mini"><b>{pct}%</b><small>of this khatam</small><div className="tilestrip" /></div>
        <div className="mini"><b>{days[today()] ?? 0}</b><small>ayahs today</small><div className="tilestrip" /></div>
      </div>

      {daily && (
        <div className="daily">
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <small style={{ opacity: 0.85, fontWeight: 700 }}>Ayah of the day · {SURAHS[daily.s - 1].en} {daily.s}:{daily.a}</small>
            <span className="sp" />
            <Link className="btn sm" style={{ background: '#f3ecdf', color: '#0f5c6e' }} to={`/cards?s=${daily.s}&a=${daily.a}`}><Icon name="card" size={16} /> Share as card</Link>
          </div>
          <div className="q">{daily.ar}</div>
          <p className="bns" style={{ margin: 0 }}>{daily.bn}</p>
        </div>
      )}
      </div>
      </div>

      <div className="tabs" role="tablist">
        <button className={tab === 'surah' ? 'on' : ''} onClick={() => setTab('surah')}>Surah</button>
        <button className={tab === 'juz' ? 'on' : ''} onClick={() => setTab('juz')}>Juz</button>
        <Link to="/page/1" style={{ padding: '12px 14px', fontWeight: 800, fontSize: 14, color: 'var(--ink3)' }}>Mushaf pages</Link>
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
      ) : (
        <div className="grid30">
          {JUZ_START.map(([s, a], i) => (
            <Link key={i} to={`/juz/${i + 1}`} className="srow">
              <span className="n"><span>{i + 1}</span></span>
              <span><b>Juz {i + 1}</b><small>from {SURAHS[s - 1].en} {s}:{a}</small></span>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
