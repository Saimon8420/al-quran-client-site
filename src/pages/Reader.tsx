import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useLocation } from 'react-router'
import { Icon } from '@/components/Icon'
import { Stitch } from '@/components/Stitch'
import { SurahPicker } from '@/components/SurahPicker'
import { Choice } from '@/components/Choice'
import { Loader } from '@/components/Loader'
import { Arabic, ArabicBlock, TajweedKey } from '@/components/Arabic'
import { ReadingSettings, SettingsSheet } from '@/components/ReadingSettings'
import { SURAHS, ayahAt, loadRange, loadSurah, loadSection, rukusOf, pageOf, sectionCount, sectionRange, arNum, type Ayah } from '@/lib/quran'
import { edition, editionName, isWordStyle, reciterName, scriptName } from '@/lib/editions'
import { useWide } from '@/lib/useWide'
import { useStore, markRead, toggleBookmark, setSettings } from '@/lib/store'
import { player, usePlayer } from '@/lib/player'
import { useSeo } from '@/lib/seo'

export function SurahPage() {
  const n = Math.min(114, Math.max(1, +(useParams().n ?? 1) || 1))
  const s = SURAHS[n - 1]
  useSeo(`Surah ${s.en} (${s.ar}) — ${s.meaning} · Bangla & English | Al-Quran`, `Read Surah ${s.en} (${s.meaning}), ${s.ayahs} ayahs, ${s.type === 'Meccan' ? 'Makki' : 'Madani'}, with Bangla and English translation and recitation. Free, no ads, works offline.`)
  return <Reader kind="surah" n={n} />
}
type Part = 'juz' | 'hizb' | 'manzil' | 'ruku'
/** A hizb is read a quarter at a time, the way the mushaf marks it. */
const partName = (kind: Part, n: number) =>
  kind === 'juz' ? `Juz ${n}` : kind === 'manzil' ? `Manzil ${n}` : kind === 'ruku' ? `Ruku ${n}` : `Hizb ${Math.ceil(n / 4)}${['', ', second quarter', ', third quarter', ', last quarter'][(n - 1) % 4]}`
export function PartPage({ kind }: { kind: Part }) {
  const n = Math.min(sectionCount(kind), Math.max(1, +(useParams().n ?? 1) || 1))
  const name = kind === 'juz' ? `Juz ${n} (Para ${n})` : partName(kind, n)
  useSeo(`${name} — Bangla & English | Al-Quran`, `Read ${name} of the Quran with Bangla and English translation and recitation. Free, no ads, works offline.`)
  return <Reader kind={kind} n={n} />
}

function Reader({ kind, n }: { kind: 'surah' | Part; n: number }) {
  const { translations, translit, tafsir, script, reciter, fullReciter, panel } = useStore((s) => s.settings)
  const eds = useMemo(() => [...(translit ? [translit] : []), ...translations, ...(tafsir ? [tafsir] : [])], [translit, translations, tafsir])
  const wide = useWide()
  const bookmarks = useStore((s) => s.bookmarks)
  const [got, setGot] = useState<{ kind: string; n: number; script: string; eds: string[]; ayahs: Ayah[] } | null>(null)
  const [err, setErr] = useState('')
  const [mode, setMode] = useState<'verse' | 'reading'>('verse')
  const [sheet, setSheet] = useState(false)
  const [reload, setReload] = useState(0)
  const { hash } = useLocation()
  const nav = useNavigate()
  const pl = usePlayer()
  const cur = pl.playing || pl.waiting ? pl.queue[pl.i] : undefined

  useEffect(() => {
    let live = true
    setErr('')
    ;(kind === 'surah' ? loadSurah(n, eds, script) : loadSection(kind, n, eds, script))
      .then((ayahs) => live && setGot({ kind, n, script, eds, ayahs }))
      .catch((e) => live && setErr(e.message || 'Could not load.'))
    return () => {
      live = false
    }
  }, [kind, n, eds, script, reload])
  // while a new translation loads, the text already on screen stays
  const here = got?.kind === kind && got.n === n ? got : null
  const ayahs = here?.ayahs ?? null
  const updating = !!here && !err && (here.script !== script || here.eds !== eds)
  const shown = here?.script ?? script

  // jump to #ayah after load
  const jumped = useRef('')
  useEffect(() => {
    const at = `${kind}-${n}${hash}`
    if (!ayahs || !hash || jumped.current === at) return
    jumped.current = at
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

  const prev = n > 1 ? `/${kind}/${n - 1}` : null
  const next = n < (kind === 'surah' ? 114 : sectionCount(kind)) ? `/${kind}/${n + 1}` : null
  const [startS, startA] = kind === 'surah' ? [n, 1] : ayahAt(sectionRange(kind, n)[0])
  const firstPage = pageOf(startS, startA)
  const label = kind === 'surah' ? '' : partName(kind, n)
  const full = kind === 'surah' ? fullReciter : null

  return (
    <div className={wide && panel ? 'rd open' : 'rd'}>
    <div className="rd-main">
      <div className="topbar">
        <SurahPicker value={kind === 'surah' ? n : undefined} label={label || undefined} onChange={(x) => nav(`/surah/${x}`)} className="h-10 w-[210px]" />
        <span className="sp" />
        <Choice label="View" value={mode} onChange={(v) => (v === 'mushaf' ? nav(`/page/${firstPage}`) : setMode(v as 'verse' | 'reading'))} options={[['verse', 'Verse'], ['reading', 'Reading'], ['mushaf', 'Mushaf']]} />
        <button className="ib" onClick={() => (wide ? setSettings({ panel: !panel }) : setSheet(true))} aria-label="Reading settings" aria-expanded={wide ? panel : sheet}><Icon name="aa" /></button>
      </div>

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
            <h1 className="disp" style={{ fontSize: 30, margin: 0 }}>{label}</h1>
            <div className="sub">{kind === 'juz' ? `Para ${n}, starts` : 'Starts'} at {SURAHS[startS - 1].en} {startS}:{startA}, page {firstPage}</div>
          </>
        )}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 14, flexWrap: 'wrap' }}>
          <button className="btn red sm" disabled={!queue.length} onClick={() => (full ? player.playFull(n, full) : player.play(queue, 0, reciter))}>
            <Icon name="play" fill size={16} /> Play {kind === 'hizb' ? 'quarter' : kind}
          </button>
          <span className="sub" style={{ alignSelf: 'center', margin: 0 }}>{reciterName(full ?? reciter)}</span>
        </div>
      </Stitch>

      {err ? (
        <div className="panel" style={{ textAlign: 'center', marginTop: 16 }}>
          <p style={{ marginTop: 0 }}>{err} Check your connection and try again — anything you opened before still works offline.</p>
          <button className="btn" onClick={() => setReload(reload + 1)}>Try again</button>
        </div>
      ) : !ayahs ? (
        <Loader lines text={`Opening ${s ? s.en : label}`} />
      ) : mode === 'reading' && !isWordStyle(shown) ? (
        <div className="q reading" aria-busy={updating}>
          {shown === 'quran-tajweed' && <TajweedKey />}
          {ayahs.map((a) => (
            <span key={a.g}>
              {a.n === 1 && a.s !== 1 && a.s !== 9 && kind !== 'surah' && <span style={{ display: 'block', textAlign: 'center' }}>بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</span>}
              <span id={`a${a.s}-${a.n}`} data-k={`${a.s}-${a.n}-${a.page}`} className={cur?.g === a.g ? 'on' : ''}><Arabic style={shown} text={a.ar} /></span> <span className="mk">{arNum(a.n)}</span>{' '}
            </span>
          ))}
        </div>
      ) : (
        <div style={{ marginTop: 6 }} aria-busy={updating}>
          {mode === 'reading' && <p className="rs-hint" style={{ textAlign: 'center' }}>{scriptName(shown)} shows a meaning under each word, so it stays in verse view.</p>}
          {shown === 'quran-tajweed' && <TajweedKey />}
          {s && s.n !== 1 && s.n !== 9 && <div className="q bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>}
          {ayahs.map((a, i) => (
            <article key={a.g} id={`a${a.s}-${a.n}`} data-k={`${a.s}-${a.n}-${a.page}`} className={`v${cur?.g === a.g ? ' on' : ''}`}>
              {kind !== 'surah' && a.n === 1 && (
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
              <ArabicBlock style={shown} text={a.ar} mark={<span className="mk">{arNum(a.n)}</span>} />
              {(here?.eds ?? []).map((e) => <Meaning key={e} id={e} text={a.tr[e]} many={(here?.eds.length ?? 0) > 1} />)}
              {a.sajda && <div className="sajdanote">۩ Sajda — a place of prostration</div>}
            </article>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24, gap: 8 }}>
        {prev ? <Link className="btn ghost" to={prev}><Icon name="back" /> Previous</Link> : <span />}
        {next ? <Link className="btn ghost" to={next}>Next <Icon name="fwd" /></Link> : <span />}
      </div>
    </div>
    {wide ? panel && <aside className="rd-side" aria-label="Reading settings"><ReadingSettings onClose={() => setSettings({ panel: false })} /></aside> : <SettingsSheet open={sheet} onClose={() => setSheet(false)} />}
    {updating && <div className="rd-wait" role="status">Loading your choice…</div>}
    </div>
  )
}

/** One translation, transliteration or tafsir under an ayah. */
function Meaning({ id, text, many }: { id: string; text: string; many: boolean }) {
  const e = edition(id)
  const [open, setOpen] = useState(false)
  if (!e || !text) return null
  const long = e.type === 'tafsir' && text.length > 330
  return (
    <div className={`tr${e.lang === 'bn' ? ' bnt' : ''}`} dir={e.rtl ? 'rtl' : undefined} lang={e.lang}>
      {(many || e.type !== 'translation') && <small dir="ltr">{editionName(e)}</small>}
      <div className={long && !open ? 'clip' : undefined}>{text}</div>
      {long && <button className="more" dir="ltr" onClick={() => setOpen(!open)}>{open ? 'Show less' : 'Read full tafsir'}</button>}
    </div>
  )
}

async function copy(a: Ayah) {
  // always the plain Uthmani text, whatever style is on screen
  const [plain] = await loadRange(a.s, a.n, a.n, []).catch(() => [])
  const tr = Object.entries(a.tr).find(([e, t]) => t && edition(e)?.type === 'translation')?.[1] ?? ''
  navigator.clipboard?.writeText([plain?.ar ?? a.ar, tr, `— ${SURAHS[a.s - 1].en} ${a.s}:${a.n}`].filter(Boolean).join('\n\n')).catch(() => {})
}
