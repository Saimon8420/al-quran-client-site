import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { ListRow, Star, StarNo } from '@/components/ListRow'
import { Input } from '@/components/ui/input'
import { JUZ_START, PAGE_START, RUKU_START, SURAHS, ayahAt, globalNo, juzPages, pageOf, place, surahAr } from '@/lib/quran'
import { useStore } from '@/lib/store'

/** All 604 mushaf pages under their juz. Pages read in this khatam join up into a ribbon. */
export function PageList() {
  const read = new Set(useStore((s) => s.pagesRead))
  const last = useStore((s) => s.last)
  const here = last ? pageOf(last.s, last.a) : 0
  const nav = useNavigate()
  const go = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const n = Math.round(+(e.currentTarget.elements.namedItem('p') as HTMLInputElement).value)
    if (n) nav(`/page/${Math.min(604, Math.max(1, n))}`)
  }
  return (
    <>
      <div className="goto">
        <form onSubmit={go}>
          <Input name="p" type="number" min={1} max={604} required placeholder="Page 1 to 604" aria-label="Page number" className="h-11 w-[150px] rounded-xl bg-card" />
          <button className="btn">Open page</button>
        </form>
        {(read.size > 0 || here > 0) && (
          <div className="key">
            {read.size > 0 && <span><i className="rib" />Read in this khatam</span>}
            {here > 0 && <span><Star className="here" />You are here</span>}
          </div>
        )}
      </div>
      <div className="pgs">
        {JUZ_START.map((p, i) => {
          const [from, to] = juzPages(i + 1)
          const end = i < 29 ? ayahAt(globalNo(...JUZ_START[i + 1]) - 1) : ([114, 6] as const)
          return (
            <div key={i} className="pj">
              <Link to={`/juz/${i + 1}`} className="srow"><StarNo n={i + 1} /><span className="srow-t"><b>Juz {i + 1}</b><small>{place(p)} to {place(end)}</small></span></Link>
              <div className="pn10">
                {Array.from({ length: to - from + 1 }, (_, k) => {
                  const n = from + k, on = read.has(n)
                  const cls = [on && 'rd', on && (k % 10 === 0 || !read.has(n - 1)) && 's', on && (k % 10 === 9 || n === to || !read.has(n + 1)) && 'e', n === here && 'nw'].filter(Boolean).join(' ')
                  return <Link key={n} to={`/page/${n}`} className={cls || undefined} title={place(PAGE_START[n - 1])} aria-label={`Page ${n}${on ? ', read' : ''}${n === here ? ', you are here' : ''}`}>{n === here && <Star />}<i>{n}</i></Link>
                })}
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}

const RUKUS = SURAHS.map((s) => ({ s, list: RUKU_START.map((p, i) => ({ from: p[1], no: i + 1, s: p[0] })).filter((r) => r.s === s.n) }))
/** Rukus under their surah; the short surahs that are a single ruku come after. */
export function RukuList() {
  return (
    <>
      <div className="rks">
        {RUKUS.filter((x) => x.list.length > 1).map(({ s, list }) => (
          <div key={s.n} className="pj">
            <Link to={`/surah/${s.n}`} className="srow"><StarNo n={s.n} /><span className="srow-t"><b>{s.en}</b><small>{list.length} rukus</small></span><span className="q">{surahAr(s.n)}</span></Link>
            <div className="pn10">{list.map((r, k) => <Link key={r.no} to={`/ruku/${r.no}`} title={`from ayah ${r.from}`} aria-label={`${s.en}, ruku ${k + 1}`}><i>{k + 1}</i></Link>)}</div>
          </div>
        ))}
      </div>
      <section className="sec">
        <h2 className="h2x">Surahs that are one ruku</h2>
        <div className="slist">{RUKUS.filter((x) => x.list.length === 1).map(({ s, list }) => <ListRow key={s.n} n={s.n} to={`/ruku/${list[0].no}`} name={s.en} sub={`${s.ayahs} ayahs`} ar={surahAr(s.n)} />)}</div>
      </section>
    </>
  )
}
