import type React from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { toBlob } from 'html-to-image'
import { Icon } from '@/components/Icon'
import { SurahPicker } from '@/components/SurahPicker'
import { Input } from '@/components/ui/input'
import { Choice } from '@/components/Choice'
import { SURAHS, loadRange, arNum, type Ayah } from '@/lib/quran'
import { Loader } from '@/components/Loader'
import { SearchIn } from '@/components/SearchIn'
import { edition, langName } from '@/lib/editions'
import { useStore } from '@/lib/store'
import { useSeo } from '@/lib/seo'
// @ts-expect-error plain JS module
import { cd, fit, fitOrSplit, RATIO, TEMPLATES, texturesReady } from '@/cards/engine.js'
import { SIZES, bigPx } from '@/cards/sizes'
import { SizePicker } from '@/components/SizePicker'
import { MakingBar, MakingCover, Spin, type Job } from '@/components/Making'

type Tpl = { id: string; name: string; about: string; family: string }
const toCard = (a: Ayah[], one: string, two: string) => ({
  ars: a.map((x) => `${x.ar} ﴿${arNum(x.n)}﴾`),
  bns: a.map((x) => x.tr[one] ?? ''),
  ens: a.map((x) => x.tr[two] ?? ''),
  ref: `${SURAHS[a[0].s - 1].en} ${a[0].s}:${a[0].n}${a.length > 1 ? `–${a[a.length - 1].n}` : ''}`,
  refar: `${SURAHS[a[0].s - 1].ar.replace(/^سُورَةُ\s*/, '')} ${arNum(a[0].n)}${a.length > 1 ? `–${arNum(a[a.length - 1].n)}` : ''}`,
})

export function Cards() {
  useSeo('Ayah card maker — share any ayah as a beautiful image | Al-Quran', 'Turn any ayah of the Quran into a designed card for Facebook, WhatsApp or Instagram, or print it. Nakshi Kantha, Jamdani, Zellige, florals and more. Bangla and English meaning.')
  const [sp, setSp] = useSearchParams()
  const s = Math.min(114, Math.max(1, +(sp.get('s') ?? 94) || 94))
  const a = Math.min(SURAHS[s - 1].ayahs, Math.max(1, +(sp.get('a') ?? 5) || 1))
  const to = Math.min(SURAHS[s - 1].ayahs, Math.max(a, +(sp.get('to') ?? a) || a))
  const [ayahs, setAyahs] = useState<Ayah[] | null>(null)
  const [err, setErr] = useState('')
  const [tpl, setTpl] = useState<string>(() => (TEMPLATES as Tpl[]).find((t) => t.id === sp.get('d'))?.id ?? 'kantha')
  const [tr, setTr] = useState('bn')
  // any translation can go on a card: Bangla ones in the first place, everything else in the second
  const mine = useStore((s) => s.settings.translations)
  const [one, setOne] = useState(() => mine.find((e) => edition(e)?.lang === 'bn') ?? 'bn.bengali')
  const [two, setTwo] = useState(() => mine.find((e) => edition(e)?.lang !== 'bn') ?? 'en.sahih')
  const [size, setSize] = useState('r-sq')
  const [ref, setRef] = useState('en')
  const [ded, setDed] = useState('')
  const [part, setPart] = useState(0)
  const [job, setJob] = useState<Job | null>(null)
  const [away, setAway] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const [parts, setParts] = useState<unknown[]>([])
  const [long, setLong] = useState(false)

  useEffect(() => {
    let live = true
    setAyahs(null)
    setErr('')
    loadRange(s, a, to, [one, two]).then((r) => live && setAyahs(r)).catch((e) => live && setErr(e.message))
    return () => {
      live = false
    }
  }, [s, a, to, one, two])

  const card = useMemo(() => (ayahs?.length ? ayahs[0].tr[one] !== undefined && ayahs[0].tr[two] !== undefined ? toCard(ayahs, one, two) : null : null), [ayahs, one, two])
  const opts = { tr, r: size, ref, ded }

  // draw the big preview
  useEffect(() => {
    const host = stage.current
    if (!host || !card) return
    host.innerHTML = ''
    const w = Math.min(host.clientWidth, 680, 560 / RATIO[size])
    document.fonts.ready.then(() => {
      host.innerHTML = ''
      const res = fitOrSplit(tpl, w, { ...opts, ayah: card }, host)
      setParts(res.parts)
      setLong(!!res.el.dataset.long)
      if (part > 0 && res.parts[part]) {
        host.innerHTML = ''
        const c = cd(tpl, w, { ...opts, ayah: res.parts[part] })
        host.appendChild(c)
        fit(c)
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card, tpl, tr, size, ref, ded, part])
  useEffect(() => setPart(0), [card, tpl, size, tr])

  // the finished or failed note goes away by itself
  useEffect(() => {
    if (!job || job.step === 'making') return
    const t = setTimeout(() => setJob(null), job.step === 'done' ? 1800 : 4000)
    return () => clearTimeout(t)
  }, [job])

  const sz = SIZES.find((x) => x.id === size)!
  const big = bigPx(sz.px)

  async function draw([w, h]: [number, number], which: number) {
    const box = document.createElement('div')
    box.style.cssText = 'position:fixed;left:-99999px;top:0'
    document.body.appendChild(box)
    try {
      const c = cd(tpl, 1080, { ...opts, ayah: parts[which] ?? card })
      box.appendChild(c)
      await Promise.all([document.fonts.ready, texturesReady.p])
      fit(c)
      const blob = await toBlob(c, { pixelRatio: 1, canvasWidth: w, canvasHeight: h, backgroundColor: getComputedStyle(c).backgroundColor })
      if (!blob) throw new Error('empty picture')
      return blob
    } finally {
      box.remove()
    }
  }
  function save(blob: Blob, which: number) {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${card!.ref.replace(/[^\w:–-]+/g, '-').replace(/:/g, '_')}${parts.length > 1 ? `-${which + 1}` : ''}-${tpl}-${sz.name.replace(/\W+/g, '')}.png`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }
  const pause = (ms: number) => new Promise((r) => setTimeout(r, ms))

  async function run(by: Job['by']) {
    if (!card || job?.step === 'making') return
    const list = by === 'all' ? parts.map((_, i) => i) : [part]
    const at = stage.current!.getBoundingClientRect()
    setAway((at.top + at.bottom) / 2 < 60 || (at.top + at.bottom) / 2 > innerHeight - 60)
    const px = by === 'big' ? big : sz.px
    try {
      for (const [i, which] of list.entries()) {
        setJob({ by, step: 'making', text: list.length > 1 ? `Making card ${i + 1} of ${list.length}` : 'Making your image', n: i, of: list.length })
        // let the star start turning before the heavy drawing, and stay long enough to be seen
        const shown = pause(list.length > 1 ? 400 : 900)
        await pause(120)
        const blob = await draw(px, which)
        await shown
        if (by !== 'share') {
          save(blob, which)
          continue
        }
        const file = new File([blob], 'ayah.png', { type: 'image/png' })
        if (!navigator.canShare?.({ files: [file] })) save(blob, which)
        else {
          try {
            await navigator.share({ files: [file], title: card.ref })
            return setJob(null)
          } catch (e) {
            if ((e as Error).name === 'AbortError') return setJob(null)
            save(blob, which)
          }
        }
      }
      setJob({ by, step: 'done', text: list.length > 1 ? `Saved ${list.length} cards` : 'Saved to your downloads', n: list.length, of: list.length })
    } catch {
      setJob({ by, step: 'failed', text: 'Could not make the image. Try again.' })
    }
  }
  /** What a button shows: its own label, or how its picture is getting on. */
  const face = (by: Job['by'], idle: React.ReactNode) =>
    job?.by !== by || job.step === 'failed' ? idle : job.step === 'making' ? <><Spin /> Making…</> : <><Icon name="ok" size={18} /> Saved</>
  const wait = !card || job?.step === 'making'

  const families = [...new Set((TEMPLATES as Tpl[]).map((t) => t.family))]
  const maxA = SURAHS[s - 1].ayahs
  return (
    <>
      <h1 className="h1">Ayah card</h1>
      <p className="sub" style={{ marginBottom: 16 }}>Pick an ayah and a design. The Quran text comes from the source and can’t be edited.</p>
      <div className="maker">
        <div className="maker-l">
          <div className="stage">
            <div ref={stage} className="stage-c" />
            {err ? <p>{err}</p> : !card && <Loader text="Opening the ayah" />}
            <MakingCover job={job} />
          </div>
          {parts.length > 1 && (
            <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 10, flexWrap: 'wrap' }}>
              <span className="muted" style={{ fontSize: 13, alignSelf: 'center' }}>Split between ayahs into {parts.length} cards:</span>
              <Choice label="Card in carousel" value={String(part)} onChange={(v) => setPart(+v)} options={parts.map((_, i) => [String(i), `${i + 1}`] as [string, string])} />
            </div>
          )}
          {long && <p className="note" style={{ textAlign: 'center' }}>This ayah is long for this size — Portrait or Story reads best.</p>}
        </div>
        <div>
          <div className="panel">
            <div className="field">
              <span className="lbl">Ayah</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 64px 64px', gap: 8 }}>
                <SurahPicker value={s} onChange={(x) => setSp({ s: String(x), a: '1' })} className="h-10 w-full" />
                <Input className="h-10 rounded-xl bg-card text-center font-semibold" type="number" min={1} max={maxA} value={a} aria-label="From ayah" onChange={(e) => setSp({ s: String(s), a: e.target.value, to: String(Math.max(+e.target.value, to)) })} />
                <Input className="h-10 rounded-xl bg-card text-center font-semibold" type="number" min={a} max={Math.min(maxA, a + 9)} value={to} aria-label="To ayah" onChange={(e) => setSp({ s: String(s), a: String(a), to: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <span className="lbl">Meaning</span>
              <Choice label="Meaning" value={tr} onChange={setTr} options={[['bn', 'বাংলা'], ['en', langName(edition(two)?.lang ?? 'en')], ['both', 'Both'], ['none', 'Arabic only']]} />
              {tr !== 'none' && <SearchIn value={tr === 'bn' ? one : two} onChange={(v) => (edition(v)?.lang === 'bn' ? (setOne(v), setTr(tr === 'both' ? 'both' : 'bn')) : (setTwo(v), setTr(tr === 'both' ? 'both' : 'en')))} className="mt-2 h-10! w-full rounded-xl bg-card font-semibold" />}
            </div>
            <div className="field">
              <SizePicker value={size} onChange={setSize} />
            </div>
            <div className="field">
              <span className="lbl">Reference</span>
              <Choice label="Reference" value={ref} onChange={setRef} options={[['en', 'English'], ['ar', 'Arabic'], ['off', 'Hide']]} />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <span className="lbl">Dedication (optional)</span>
              <Input className="h-10 rounded-xl bg-card" maxLength={60} value={ded} onChange={(e) => setDed(e.target.value)} placeholder="For Ammu, with duas" />
            </div>
          </div>
          <div className="mk-btns">
            <button className="btn ghost" onClick={() => run('share')} disabled={wait}>{face('share', <><Icon name="share" size={18} /> Share</>)}</button>
            <button className="btn red" onClick={() => run('dl')} disabled={wait}>{face('dl', <><Icon name="dl" size={18} /> Download</>)}</button>
            <button className="btn ghost sm" onClick={() => run('big')} disabled={wait}>{face('big', <>Extra large <span className="muted">{big[0]} × {big[1]}</span></>)}</button>
            {parts.length > 1 && <button className="btn ghost sm" onClick={() => run('all')} disabled={wait}>{face('all', `All ${parts.length} cards`)}</button>}
          </div>
          <MakingBar job={job} show={away} />
        </div>
      </div>

      <h2 className="h2" style={{ margin: '28px 0 6px' }}>Designs</h2>
      {families.map((f) => (
        <div key={f} style={{ marginBottom: 14 }}>
          <div className="lbl" style={{ margin: '10px 0 8px' }}>{f === 'Craft' ? 'Bangladeshi & Islamic crafts' : f === 'Frames' || f === 'Floral' ? f : 'Seasons & places'}</div>
          <div className="tgrid">
            {(TEMPLATES as Tpl[]).filter((t) => t.family === f).map((t) => (
              <Thumb key={t.id} t={t} on={tpl === t.id} card={card} onPick={() => setTpl(t.id)} />
            ))}
          </div>
        </div>
      ))}
    </>
  )
}

function Thumb({ t, on, card, onPick }: { t: Tpl; on: boolean; card: unknown; onPick: () => void }) {
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const b = ref.current
    if (!b || !card) return
    const holder = b.querySelector('.th') as HTMLDivElement
    holder.innerHTML = ''
    const c = cd(t.id, 300, { ayah: card, tr: 'none', ref: 'off' })
    holder.appendChild(c)
    document.fonts.ready.then(() => {
      fit(c)
      holder.style.transform = `scale(${b.clientWidth / 300})`
    })
  }, [t.id, card])
  return (
    <button ref={ref} className={`tthumb${on ? ' on' : ''}`} onClick={onPick} aria-label={t.name} title={t.about}>
      <div className="th" style={{ transformOrigin: '0 0', position: 'absolute', inset: 0 }} />
      <span>{t.name}</span>
    </button>
  )
}
