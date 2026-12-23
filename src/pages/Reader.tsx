import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useLocation } from 'react-router'
import { Icon } from '@/components/Icon'
import { Stitch } from '@/components/Stitch'
import { SurahPicker } from '@/components/SurahPicker'
import { Slider } from '@/components/ui/slider'
import { Choice, MultiChoice } from '@/components/Choice'
import { SURAHS, TRANSLATIONS, JUZ_START, loadSurah, loadSection, rukusOf, pageOf, arNum, type Ayah } from '@/lib/quran'
import { useStore, markRead, toggleBookmark, setSettings } from '@/lib/store'
import { player, usePlayer } from '@/lib/player'
import { useSeo } from '@/lib/seo'

export function SurahPage() {
  const n = Math.min(114, Math.max(1, +(useParams().n ?? 1) || 1))
  const s = SURAHS[n - 1]
  useSeo(`Surah ${s.en} (${s.ar}) — ${s.meaning} · Bangla & English | Al-Quran`, `Read Surah ${s.en} (${s.meaning}), ${s.ayahs} ayahs, ${s.type === 'Meccan' ? 'Makki' : 'Madani'}, with Bangla and English translation and recitation. Free, no ads, works offline.`)
  return <Reader kind="surah" n={n} />
}
export function JuzPage() {
  const n = Math.min(30, Math.max(1, +(useParams().n ?? 1) || 1))
  useSeo(`Juz ${n} (Para ${n}) — Bangla & English | Al-Quran`, `Read Juz ${n} (Para ${n}) of the Quran with Bangla and English translation and recitation. Free, no ads, works offline.`)
  return <Reader kind="juz" n={n} />
}

function Reader({ kind, n }: { kind: 'surah' | 'juz'; n: number }) {
  const eds = useStore((s) => s.settings.translations)
  const reciter = useStore((s) => s.settings.reciter)
  const bookmarks = useStore((s) => s.bookmarks)
  const [ayahs, setAyahs] = useState<Ayah[] | null>(null)
  const [err, setErr] = useState('')
  const [mode, setMode] = useState<'verse' | 'reading'>('verse')
  const [showTr, setShowTr] = useState(false)
  const [reload, setReload] = useState(0)
  const { hash } = useLocation()
  const nav = useNavigate()
  const pl = usePlayer()
  const cur = pl.playing || pl.waiting ? pl.queue[pl.i] : undefined

  useEffect(() => {
    let live = true
    setAyahs(null)
    setErr('')
    ;(kind === 'surah' ? loadSurah(n, eds) : loadSection('juz', n, eds))
      .then((a) => live && setAyahs(a))
      .catch((e) => live && setErr(e.message || 'Could not load.'))
    return () => {
      live = false
    }
  }, [kind, n, eds, reload])

  // jump to #ayah after load
  useEffect(() => {
    if (!ayahs || !hash) return
    const el = document.getElementById(`a${kind === 'surah' ? `${n}-` : ''}${hash.slice(1)}`) ?? document.getElementById(`a${hash.slice(1)}`)
    el?.scrollIntoView({ block: 'center' })
  }, [ayahs, hash, kind, n])

  // follow the reciter
  useEffect(() => {
    if (cur) document.getElementById(`a${cur.s}-${cur.n}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [cur])

  // count an ayah as read when it has been on screen for a moment
  const seen = useRef(new Set<string>())
  useEffect(() => {
    if (!ayahs) return
    const timers = new Map<Element, ReturnType<typeof setTimeout>>()
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          if (e.isIntersecting) {
            timers.set(e.target, setTimeout(() => {
              const k = (e.target as HTMLElement).dataset.k!
              if (seen.current.has(k)) return
              seen.current.add(k)
              const [s, a, p] = k.split('-').map(Number)
              markRead(s, a, p)
            }, 2500))
          } else clearTimeout(timers.get(e.target))
        }
      },
      { threshold: 0.6 },
    )
    document.querySelectorAll('[data-k]').forEach((el) => io.observe(el))
    return () => (io.disconnect(), timers.forEach(clearTimeout))
  }, [ayahs, mode])

  const queue = useMemo(() => ayahs?.map((a) => ({ s: a.s, n: a.n, g: a.g })) ?? [], [ayahs])
  const s = kind === 'surah' ? SURAHS[n - 1] : null
  const rukus = s ? rukusOf(s.n) : []
  const lastRead = useStore((st) => st.last)
  const readUpTo = s && lastRead?.s === s.n ? lastRead.a : 0

  const prev = kind === 'surah' ? (n > 1 ? `/surah/${n - 1}` : null) : n > 1 ? `/juz/${n - 1}` : null
  const next = kind === 'surah' ? (n < 114 ? `/surah/${n + 1}` : null) : n < 30 ? `/juz/${n + 1}` : null
  const firstPage = s ? pageOf(s.n, 1) : pageOf(...JUZ_START[n - 1])

  return (
    <>
      <div className="topbar">
        <SurahPicker value={kind === 'surah' ? n : undefined} label={kind === 'juz' ? `Juz ${n}` : undefined} onChange={(x) => nav(`/surah/${x}`)} className="h-10 w-[210px]" />
        <span className="sp" />
        <Choice label="View" value={mode} onChange={(v) => (v === 'mushaf' ? nav(`/page/${firstPage}`) : setMode(v as 'verse' | 'reading'))} options={[['verse', 'Verse'], ['reading', 'Reading'], ['mushaf', 'Mushaf']]} />
        <button className="ib" onClick={() => setShowTr(!showTr)} aria-label="Translations and text size"><Icon name="aa" /></button>
      </div>

      {showTr && <ReaderSettings onClose={() => setShowTr(false)} />}

      <Stitch className="panel surahhead">
        {s ? (
          <>
            <h1 className="sr">Surah {s.en} — {s.meaning}</h1>
            <div className="nm q" aria-hidden>{s.ar}</div>
            <div className="disp" style={{ fontSize: 22 }}>{s.en}</div>
            <div className="sub">{s.meaning} · {s.ayahs} ayahs · {s.type === 'Meccan' ? 'Makki' : 'Madani'} · page {firstPage}</div>
            {rukus.length > 1 && (
              <div className="glance" aria-label="Surah at a glance: rukus">
                {rukus.map((a, i) => {
                  const end = (rukus[i + 1] ?? s.ayahs + 1) - 1
                  return <a key={a} href={`#${a}`} title={`Ruku ${i + 1} · ayahs ${a}–${end}`} className={end <= readUpTo ? 'd' : ''} style={{ flex: end - a + 1 }} />
                })}
              </div>
            )}
          </>
        ) : (
          <>
            <h1 className="disp" style={{ fontSize: 30, margin: 0 }}>Juz {n}</h1>
            <div className="sub">Para {n} · starts at {SURAHS[JUZ_START[n - 1][0] - 1].en} {JUZ_START[n - 1][0]}:{JUZ_START[n - 1][1]}</div>
          </>
        )}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 14, flexWrap: 'wrap' }}>
          <button className="btn red sm" disabled={!queue.length} onClick={() => player.play(queue, 0, reciter)}>
            <Icon name="play" fill size={16} /> Play {kind}
          </button>
        </div>
      </Stitch>

      {err ? (
        <div className="panel" style={{ textAlign: 'center', marginTop: 16 }}>
          <p style={{ marginTop: 0 }}>{err} Check your connection and try again — anything you opened before still works offline.</p>
          <button className="btn" onClick={() => setReload(reload + 1)}>Try again</button>
        </div>
      ) : !ayahs ? (
        <div style={{ display: 'grid', gap: 12, marginTop: 16 }}>
          {[0, 1, 2].map((i) => <div key={i} className="skel" style={{ height: 120 }} />)}
        </div>
      ) : mode === 'reading' ? (
        <div className="q reading">
          {ayahs.map((a) => (
            <span key={a.g}>
              {a.n === 1 && a.s !== 1 && a.s !== 9 && kind === 'juz' && <span style={{ display: 'block', textAlign: 'center' }}>بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</span>}
              <span id={`a${a.s}-${a.n}`} data-k={`${a.s}-${a.n}-${a.page}`} className={cur?.g === a.g ? 'on' : ''}>{a.ar}</span> <span className="mk">{arNum(a.n)}</span>{' '}
            </span>
          ))}
        </div>
      ) : (
        <div style={{ marginTop: 6 }}>
          {s && s.n !== 1 && s.n !== 9 && <div className="q bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>}
          {ayahs.map((a, i) => (
            <article key={a.g} id={`a${a.s}-${a.n}`} data-k={`${a.s}-${a.n}-${a.page}`} className={`v${cur?.g === a.g ? ' on' : ''}`}>
              {kind === 'juz' && a.n === 1 && (
                <div className="disp" style={{ fontSize: 20, margin: '10px 0 4px', color: 'var(--red)' }}>{SURAHS[a.s - 1].n}. {SURAHS[a.s - 1].en}</div>
              )}
              <div className="vhead">
                <span className="no" id={kind === 'surah' ? String(a.n) : undefined}>{a.s}:{a.n}</span>
                <button className="ib" aria-label={`Play ayah ${a.n}`} onClick={() => player.play(queue, i, reciter)}><Icon name="play" size={18} /></button>
                <button className="ib" aria-label="Bookmark" onClick={() => toggleBookmark(a.s, a.n)} style={bookmarks.some((b) => b.s === a.s && b.a === a.n) ? { color: 'var(--red)' } : undefined}>
                  <Icon name="mark" size={18} fill={bookmarks.some((b) => b.s === a.s && b.a === a.n)} />
                </button>
                <button className="ib" aria-label="Copy ayah with source" onClick={() => copy(a)}><Icon name="copy" size={18} /></button>
                <Link className="ib" aria-label="Make an ayah card" to={`/cards?s=${a.s}&a=${a.n}`}><Icon name="card" size={18} /></Link>
              </div>
              <div className="q ar">{a.ar} <span className="mk">{arNum(a.n)}</span></div>
              {eds.map((e) =>
                a.tr[e] ? (
                  <div key={e} className={`tr${e.startsWith('bn') ? ' bnt' : ''}`} dir={e.startsWith('ur') ? 'rtl' : undefined}>
                    {eds.length > 1 && <small>{TRANSLATIONS.find((t) => t.id === e)?.label}</small>}
                    {a.tr[e]}
                  </div>
                ) : null,
              )}
              {a.sajda && <div className="sajdanote">۩ Sajda — a place of prostration</div>}
            </article>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24, gap: 8 }}>
        {prev ? <Link className="btn ghost" to={prev}><Icon name="back" /> Previous</Link> : <span />}
        {next ? <Link className="btn ghost" to={next}>Next <Icon name="fwd" /></Link> : <span />}
      </div>
    </>
  )
}

function copy(a: Ayah) {
  const tr = Object.values(a.tr)[0] ?? ''
  const text = `${a.ar}\n\n${tr}\n\n— ${SURAHS[a.s - 1].en} ${a.s}:${a.n}`
  navigator.clipboard?.writeText(text).catch(() => {})
}

export function ReaderSettings({ onClose }: { onClose: () => void }) {
  const st = useStore((s) => s.settings)
  return (
    <div className="panel" style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <span className="lbl">Translations — up to 4, in this order</span>
        <span className="sp" />
        <button className="ib" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
      </div>
      <div style={{ marginTop: 8 }}>
        <MultiChoice label="Translations" value={st.translations} onChange={(v) => setSettings({ translations: v.slice(-4) })} options={TRANSLATIONS.map((t) => [t.id, t.label] as [string, string])} />
      </div>
      <label className="lbl" style={{ display: 'block', marginTop: 16 }}>Arabic size</label>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Slider min={22} max={46} step={1} value={[st.arabicSize]} onValueChange={([v]) => setSettings({ arabicSize: v })} className="flex-1" aria-label="Arabic size" />
        <span className="q" style={{ fontSize: st.arabicSize }}>بِسْمِ</span>
      </div>
    </div>
  )
}
