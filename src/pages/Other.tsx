import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Icon } from '@/components/Icon'
import { ListRow } from '@/components/ListRow'
import { Input } from '@/components/ui/input'
import { SmallLoader } from '@/components/Loader'
import { SearchIn } from '@/components/SearchIn'
import { edition, editionForWord } from '@/lib/editions'
import { SURAHS, surahAr, search, parseQuery, type Hit } from '@/lib/quran'
import { useStore } from '@/lib/store'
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
