import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type TouchEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Icon } from '@/components/Icon'
import { Choice } from '@/components/Choice'
import { Slider } from '@/components/ui/slider'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { Loader } from '@/components/Loader'
import { Arabic } from '@/components/Arabic'
import { SettingsSheet } from '@/components/ReadingSettings'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { BUNDLED, SURAHS, UTHMANI, loadPage, pageTexts, peekPage, arNum, type Ayah } from '@/lib/quran'
import { edition, editionName, isWordStyle, shortName } from '@/lib/editions'
import { useStore, markRead, toggleBookmark } from '@/lib/store'
import { player, usePlayer } from '@/lib/player'
import { useSeo } from '@/lib/seo'

const LAST = 604
const arName = (s: number) => SURAHS[s - 1].ar.replace(/^سُورَةُ\s*/, '')

// up to this width the meanings open in a sheet instead of sitting beside the page
const mq = window.matchMedia('(max-width: 1100px)')
const useNarrow = () =>
  useSyncExternalStore(
    (f) => (mq.addEventListener('change', f), () => mq.removeEventListener('change', f)),
    () => mq.matches,
  )

/** Largest text that shows the whole page without scrolling (wide screens); narrow screens use the size from CSS. */
function useFitText(narrow: boolean, ayahs: Ayah[] | null, scale: number, look: unknown) {
  const box = useRef<HTMLDivElement>(null)
  const text = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const b = box.current
    const fit = () => {
      const t = text.current
      if (!b || !t) return
      if (narrow) {
        t.style.fontSize = b.style.overflow = ''
        return
      }
      b.style.overflow = 'hidden' // a scrollbar would change the line breaks while measuring
      let lo = 19
      let hi = 40
      while (hi - lo > 0.25) {
        const mid = (lo + hi) / 2
        t.style.fontSize = `${mid}px`
        if (b.scrollHeight > b.clientHeight) hi = mid
        else lo = mid
      }
      t.style.fontSize = `${lo * scale}px`
      if (b.scrollHeight > b.clientHeight) b.style.overflow = ''
    }
    fit()
    const ro = new ResizeObserver(fit)
    if (b) ro.observe(b)
    document.fonts.addEventListener('loadingdone', fit)
    return () => {
      ro.disconnect()
      document.fonts.removeEventListener('loadingdone', fit)
    }
  }, [narrow, ayahs, scale, look])
  return { box, text }
}

function Turn({ to, label }: { to: number; label: 'Previous' | 'Next' }) {
  const next = label === 'Next'
  const cls = `btn mu-btn${next ? '' : ' quiet'}`
  const inner = (
    <>
      {!next && <Icon name="back" />}
      <span className="mu-wide">{next ? 'Next page' : label}</span>
      {next && <Icon name="fwd" />}
    </>
  )
  // at the first and last page this is a greyed-out button, not a link to nowhere
  return to < 1 || to > LAST ? (
    <button className={cls} disabled aria-label={`${label} page`}>{inner}</button>
  ) : (
    <Link className={cls} to={`/page/${to}`} aria-label={`${label} page`}>{inner}</Link>
  )
}

function Actions({ a, onListen }: { a: Ayah; onListen: () => void }) {
  const saved = useStore((s) => s.bookmarks).some((b) => b.s === a.s && b.a === a.n)
  return (
    <div className="mu-act">
      <button onClick={onListen}><Icon name="play" size={17} /> Listen</button>
      <button onClick={() => toggleBookmark(a.s, a.n)} aria-pressed={saved} className={saved ? 'on' : ''}><Icon name="mark" size={17} fill={saved} /> {saved ? 'Saved' : 'Save'}</button>
      <Link to={`/cards?s=${a.s}&a=${a.n}`}><Icon name="card" size={17} /> Make card</Link>
    </div>
  )
}

const Star = () => (
  <svg viewBox="0 0 24 24" aria-hidden><path d="M12 1.5 15.1 4.6 19.4 4.6 19.4 8.9 22.5 12 19.4 15.1 19.4 19.4 15.1 19.4 12 22.5 8.9 19.4 4.6 19.4 4.6 15.1 1.5 12 4.6 8.9 4.6 4.6 8.9 4.6z" /></svg>
)

export function MushafPage() {
  const n = Math.min(LAST, Math.max(1, +(useParams().n ?? 1) || 1))
  const nav = useNavigate()
  const narrow = useNarrow()
  const settings = useStore((s) => s.settings)
  const { translations, translit, tafsir, font } = settings
  const eds = useMemo(() => {
    const all = [...translations, ...(translit ? [translit] : []), ...(tafsir ? [tafsir] : [])]
    return all.length ? all : BUNDLED
  }, [translations, translit, tafsir])
  // a page has no room for a meaning under every word, so those styles use the plain text here
  const script = isWordStyle(settings.script) ? UTHMANI : settings.script
  const pl = usePlayer()
  const cur = pl.playing || pl.waiting ? pl.queue[pl.i]?.g : undefined

  const [loaded, setLoaded] = useState<{ n: number; ayahs: Ayah[] } | null>(null)
  const [failed, setFailed] = useState<{ n: number; msg: string } | null>(null)
  const [retry, setRetry] = useState(0)
  const [extra, setExtra] = useState<Record<string, Record<number, string>>>({})
  const [picked, setPicked] = useState<number | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const [drag, setDrag] = useState<number | null>(null)
  const [chosen, setChosen] = useState<string | null>(null)
  const [sheet, setSheet] = useState(false)

  const lang = chosen && eds.includes(chosen) ? chosen : eds[0]
  const ayahs = loaded?.n === n ? loaded.ayahs : peekPage(n)
  const err = !ayahs && failed?.n === n ? failed.msg : ''
  const styled = script === UTHMANI ? null : ayahs && ayahs.every((a) => extra[script]?.[a.g]) ? extra[script] : null
  const pick = ayahs?.find((a) => a.g === picked) ?? null
  const first = ayahs?.[0]
  const surahs = useMemo(() => [...new Set(ayahs?.map((a) => a.s) ?? [])], [ayahs])
  const queue = useMemo(() => ayahs?.map((a) => ({ s: a.s, n: a.n, g: a.g })) ?? [], [ayahs])
  const { box, text } = useFitText(narrow, ayahs, settings.arabicSize / 30, styled ? font + script : font)
  const list = useRef<HTMLDivElement>(null)
  const names = surahs.map((s) => SURAHS[s - 1].en)
  const title = !names.length ? `Page ${n}` : names.length > 2 ? `${names[0]} to ${names[names.length - 1]}` : names.join(' and ')
  const meaning = (a: Ayah, ed: string) => a.tr[ed] ?? extra[ed]?.[a.g] ?? '…'
  const listen = (i: number) => player.play(queue, i, settings.reciter)

  useSeo(`Quran page ${n} — Madani Mushaf | Al-Quran`, `Page ${n} of 604 of the Madani Mushaf, with Bangla and English translation for every ayah.`)

  useEffect(() => {
    let live = true
    let timer = 0
    loadPage(n)
      .then((a) => {
        if (!live) return
        setLoaded({ n, ayahs: a })
        const end = a[a.length - 1]
        timer = window.setTimeout(() => markRead(end.s, end.n, n), 4000)
        // have the neighbours ready, so turning the page is instant
        for (const p of [n + 1, n - 1]) if (p >= 1 && p <= LAST) loadPage(p).catch(() => {})
      })
      .catch((e) => live && setFailed({ n, msg: e.message }))
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [n, retry])

  // translations we don't ship come from alquran.cloud; the page itself never waits for them
  useEffect(() => {
    let live = true
    const want = [...eds, script].filter((e) => e !== UTHMANI && !BUNDLED.includes(e))
    if (want.length && ayahs)
      pageTexts(ayahs, want)
        .then((t) => live && setExtra((x) => ({ ...x, ...Object.fromEntries(Object.entries(t).map(([e, m]) => [e, { ...x[e], ...m }])) })))
        .catch(() => {})
    return () => {
      live = false
    }
  }, [ayahs, eds, script])

  // arrow keys turn the page, unless a control that uses them has the focus
  // (layout effect: a quick second press must already see the new page number)
  useLayoutEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.defaultPrevented || (e.target as HTMLElement).closest?.('input, [role=slider], [role=group], [role=dialog]')) return
      if (e.key === 'ArrowRight' && n < LAST) nav(`/page/${n + 1}`)
      if (e.key === 'ArrowLeft' && n > 1) nav(`/page/${n - 1}`)
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [n, nav])

  // keep the chosen or recited ayah in view in the meanings list
  const focus = cur ?? picked
  useEffect(() => {
    const l = list.current
    if (!l) return
    const row = focus ? l.querySelector<HTMLElement>(`[data-g="${focus}"]`) : null
    l.scrollTo({ top: row ? row.offsetTop - 20 : 0, behavior: row ? 'smooth' : 'auto' })
  }, [focus, n])

  // without the list, scroll the page itself along with the reciter
  useEffect(() => {
    if (narrow && cur) document.querySelector(`.mu-a[data-g="${cur}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [narrow, cur])

  const touch = useRef({ x: 0, y: 0 })
  const swipe = {
    onTouchStart: (e: TouchEvent) => {
      touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    },
    onTouchEnd: (e: TouchEvent) => {
      const dx = e.changedTouches[0].clientX - touch.current.x
      const dy = e.changedTouches[0].clientY - touch.current.y
      const to = n + (dx < 0 ? 1 : -1)
      if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy) && to >= 1 && to <= LAST) nav(`/page/${to}`)
    },
  }
  const state = (g: number) => (g === cur || g === picked ? ' on' : g === hover ? ' h' : '')

  return (
    <div className={`mu${pl.queue.length ? ' has-player' : ''}`}>
      <header className="mu-head">
        <div style={{ minWidth: 0 }}>
          <h1>{title}</h1>
          <p>Page {n}{first ? `, Juz ${first.juz}` : ''}</p>
        </div>
        <span className="sp" />
        <button className="btn mu-btn quiet" disabled={!queue.length} onClick={() => listen(0)} aria-label="Listen to this page"><Icon name="play" /><span className="mu-wide">Listen to this page</span></button>
        <Link className="btn mu-btn quiet" to={first ? `/surah/${first.s}#${first.n}` : '/surah/1'} aria-label="Verse view"><Icon name="read" /><span className="mu-wide">Verse view</span></Link>
        <button className="btn mu-btn quiet" onClick={() => setSheet(true)} aria-label="Reading settings"><Icon name="aa" /></button>
      </header>

      <div className="mu-stage">
        <article className="mu-leaf" {...swipe}>
          <div className="mu-in">
            <div className="mu-run" aria-hidden>
              <span>{first ? `سورة ${arName(first.s)}` : ''}</span>
              <span>{first ? `الجزء ${arNum(first.juz)}` : ''}</span>
            </div>
            <div className="mu-body" ref={box}>
              {err ? (
                <div className="mu-msg">
                  <p>{err}</p>
                  <button className="btn" onClick={() => (setFailed(null), setRetry(retry + 1))}>Try again</button>
                </div>
              ) : !ayahs ? (
                <div className="mu-msg"><Loader text={`Opening page ${n}`} /></div>
              ) : (
                <div className="mu-text q" ref={text} lang="ar">
                  {ayahs.map((a) => (
                    <span key={a.g}>
                      {a.n === 1 && (
                        <span className="mu-open">
                          <span className="mu-ban"><i /><span>سورة {arName(a.s)}</span><i /></span>
                          {a.s !== 1 && a.s !== 9 && <span className="mu-bis">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</span>}
                        </span>
                      )}
                      <span
                        className={`mu-a${state(a.g)}`}
                        data-g={a.g}
                        role="button"
                        tabIndex={0}
                        onClick={() => setPicked(a.g)}
                        onKeyDown={(e) => {
                          if (e.key !== 'Enter' && e.key !== ' ') return
                          e.preventDefault()
                          setPicked(a.g)
                        }}
                        onMouseEnter={() => setHover(a.g)}
                        onMouseLeave={() => setHover(null)}
                      >{styled ? <Arabic style={script} text={styled[a.g]} /> : a.ar}</span>{' '}
                      <span className={`mu-no${a.n > 99 ? ' d3' : ''}`}><Star /><b>{arNum(a.n)}</b></span>{' '}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="mu-pn" aria-hidden>{arNum(n)}</div>
          </div>
        </article>

        {!narrow && (
          <section className="mu-mean" aria-label="Meaning">
            <div className="mu-mh">
              <h2>Meaning</h2>
              {eds.length > 1 && eds.length < 4 && !tafsir && !translit ? (
                <Choice label="Translation" value={lang} onChange={setChosen} options={eds.map((e) => [e, shortName(e, eds)])} />
              ) : eds.length > 1 && (
                <Select value={lang} onValueChange={setChosen}>
                  <SelectTrigger className="h-10 max-w-[270px] rounded-xl bg-card font-semibold" aria-label="Translation"><SelectValue /></SelectTrigger>
                  <SelectContent>{eds.map((e) => <SelectItem key={e} value={e}>{editionName(edition(e)!)}</SelectItem>)}</SelectContent>
                </Select>
              )}
            </div>
            <div className="mu-list" ref={list}>
              {ayahs?.map((a, i) => (
                <div key={a.g}>
                  {surahs.length > 1 && a.s !== ayahs[i - 1]?.s && <h3>{SURAHS[a.s - 1].en}</h3>}
                  <div className={`mu-m${state(a.g)}`} data-g={a.g} onClick={() => setPicked(a.g)} onMouseEnter={() => setHover(a.g)} onMouseLeave={() => setHover(null)}>
                    <b>{a.n}</b>
                    <div>
                      <p className={lang.startsWith('bn') ? 'bns' : ''} dir={edition(lang)?.rtl ? 'rtl' : undefined}>{meaning(a, lang)}</p>
                      {a.g === picked && <Actions a={a} onListen={() => listen(i)} />}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="mu-turn">
        <Turn to={n - 1} label="Previous" />
        <Slider min={1} max={LAST} step={1} value={[drag ?? n]} onValueChange={([v]) => setDrag(v)} onValueCommit={([v]) => (setDrag(null), nav(`/page/${v}`))} aria-label="Go to page" />
        <span className="mu-where"><span className="mu-wide">Page {drag ?? n} of {LAST}</span><span className="mu-slim">{drag ?? n} / {LAST}</span></span>
        <Turn to={n + 1} label="Next" />
      </div>

      <Sheet modal={false} open={narrow && !!pick} onOpenChange={(o) => !o && setPicked(null)}>
        <SheetContent side="bottom" aria-describedby={undefined} className="mu-sheet max-h-[62dvh] gap-1 overflow-y-auto rounded-t-3xl border-0 bg-[var(--card)] px-5 pt-4 pb-5">
          {pick && (
            <>
              <SheetTitle className="pr-10">{SURAHS[pick.s - 1].en} {pick.s}:{pick.n}</SheetTitle>
              {eds.map((e) => (
                <p key={e} className={e.startsWith('bn') ? 'bns' : ''} dir={edition(e)?.rtl ? 'rtl' : undefined}>{meaning(pick, e)}</p>
              ))}
              <Actions a={pick} onListen={() => (listen(ayahs!.indexOf(pick)), setPicked(null))} />
            </>
          )}
        </SheetContent>
      </Sheet>
      <SettingsSheet open={sheet} onClose={() => setSheet(false)} />
    </div>
  )
}
