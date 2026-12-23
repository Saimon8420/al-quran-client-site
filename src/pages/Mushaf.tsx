import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Icon } from '@/components/Icon'
import { Stitch } from '@/components/Stitch'
import { SURAHS, loadSection, arNum, type Ayah } from '@/lib/quran'
import { useStore, markRead } from '@/lib/store'
import { useSeo } from '@/lib/seo'

export function MushafPage() {
  const n = Math.min(604, Math.max(1, +(useParams().n ?? 1) || 1))
  const nav = useNavigate()
  const [ayahs, setAyahs] = useState<Ayah[] | null>(null)
  const [err, setErr] = useState('')
  const eds = useStore((s) => s.settings.translations)
  const [pick, setPick] = useState<Ayah | null>(null)
  useSeo(`Quran page ${n} — Madani Mushaf | Al-Quran`, `Page ${n} of 604 of the Madani Mushaf, with Bangla and English translation for every ayah.`)

  useEffect(() => {
    let live = true
    setAyahs(null)
    setErr('')
    setPick(null)
    loadSection('page', n, eds.slice(0, 2))
      .then((a) => {
        if (!live) return
        setAyahs(a)
        const t = setTimeout(() => a[0] && markRead(a[a.length - 1].s, a[a.length - 1].n, n), 4000)
        return () => clearTimeout(t)
      })
      .catch((e) => live && setErr(e.message))
    return () => {
      live = false
    }
  }, [n, eds])

  // arrow keys turn the page (right-to-left book)
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && n < 604) nav(`/page/${n + 1}`)
      if (e.key === 'ArrowRight' && n > 1) nav(`/page/${n - 1}`)
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [n, nav])

  const first = ayahs?.[0]
  return (
    <>
      <div className="topbar">
        <Link className="ib" to={first ? `/surah/${first.s}#${first.n}` : '/'} aria-label="Back to verse view"><Icon name="back" /></Link>
        <h1 className="h2" style={{ fontSize: 22 }}>Page {n}</h1>
        <span className="muted" style={{ fontSize: 13 }}>{first ? `${SURAHS[first.s - 1].en} · Juz ${first.juz}` : ''}</span>
        <span className="sp" />
        <Link className="ib" to={n < 604 ? `/page/${n + 1}` : '#'} aria-label="Next page"><Icon name="back" /></Link>
        <Link className="ib" to={n > 1 ? `/page/${n - 1}` : '#'} aria-label="Previous page"><Icon name="fwd" /></Link>
      </div>
      <Stitch className="mpage">
        {err ? (
          <p>{err}</p>
        ) : !ayahs ? (
          <div className="skel" style={{ height: 480 }} />
        ) : (
          <div className="q mtext">
            {ayahs.map((a) => (
              <span key={a.g}>
                {a.n === 1 && (
                  <span style={{ display: 'block' }}>
                    <span className="mband" style={{ display: 'grid' }}><span>سورة {SURAHS[a.s - 1].ar.replace(/^سُورَةُ\s*/, '')}</span></span>
                    {a.s !== 1 && a.s !== 9 && <span style={{ display: 'block', textAlign: 'center' }}>بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</span>}
                  </span>
                )}
                <span role="button" tabIndex={0} onClick={() => setPick(a)} onKeyDown={(e) => e.key === 'Enter' && setPick(a)} style={{ cursor: 'pointer', background: pick?.g === a.g ? 'var(--hl)' : undefined, borderRadius: 6 }}>{a.ar}</span>{' '}
                <span className="mk">{arNum(a.n)}</span>{' '}
              </span>
            ))}
          </div>
        )}
        <div className="mfoot"><span>{first ? `Juz ${first.juz}` : ''}</span><span>{arNum(n)}</span><span>{first ? SURAHS[first.s - 1].en : ''}</span></div>
      </Stitch>
      {pick && (
        <div className="panel" style={{ marginTop: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <b>{SURAHS[pick.s - 1].en} {pick.s}:{pick.n}</b>
            <span className="sp" />
            <Link className="btn sm ghost" to={`/cards?s=${pick.s}&a=${pick.n}`}><Icon name="card" size={16} /> Make a card</Link>
            <button className="ib" onClick={() => setPick(null)} aria-label="Close"><Icon name="x" /></button>
          </div>
          {Object.entries(pick.tr).map(([k, v]) => (
            <p key={k} className={k.startsWith('bn') ? 'bns' : ''} style={{ margin: '8px 0 0', lineHeight: 1.7 }}>{v}</p>
          ))}
        </div>
      )}
      <p className="muted" style={{ textAlign: 'center', fontSize: 12.5 }}>Use the arrow keys to turn pages · tap an ayah for its meaning</p>
    </>
  )
}
