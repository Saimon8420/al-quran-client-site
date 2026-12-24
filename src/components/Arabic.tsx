import { Fragment, memo } from 'react'
import { isWordStyle } from '@/lib/editions'
import { arNum } from '@/lib/quran'
import { TAJWEED, tajweed, words } from '@/lib/arabic'

/** Arabic in whichever text style was chosen, as running text. */
export function Arabic({ style, text }: { style: string; text: string }) {
  if (style !== 'quran-tajweed') return text
  return tajweed(text).map((p, i) => (p.rule ? <span key={i} className="tj" title={TAJWEED[p.rule]?.[1]} style={{ ['--c' as string]: TAJWEED[p.rule]?.[0] }}>{p.t}</span> : p.t))
}
/**
 * Arabic for lines stretched to the full width. Chrome miscounts the spaces in long Arabic lines and
 * can stretch the middle of a word, so every word gets its own box. A stop sign stays with the word before it.
 */
export const ArabicWords = memo(function ArabicWords({ style, text }: { style: string; text: string }) {
  const list: { t: string; rule?: string }[][] = [[]]
  for (const p of style === 'quran-tajweed' ? tajweed(text) : [{ t: text } as { t: string; rule?: string }])
    p.t.split(/\s+/).forEach((t, i) => {
      if (i) list.push([])
      if (t) list[list.length - 1].push({ t, rule: p.rule })
    })
  const boxes: { t: string; rule?: string }[][] = []
  for (const w of list) {
    if (!w.length) continue
    if (boxes.length && /^[\u06D6-\u06DC\u06E9]+$/.test(w.map((p) => p.t).join(''))) boxes[boxes.length - 1].push({ t: ' ' }, ...w)
    else boxes.push([...w])
  }
  return boxes.map((w, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span className="wd">{w.map((p, k) => (p.rule ? <span key={k} className="tj" title={TAJWEED[p.rule]?.[1]} style={{ ['--c' as string]: TAJWEED[p.rule]?.[0] }}>{p.t}</span> : p.t))}</span>
    </Fragment>
  ))
})
/** The ayah number in its ring. */
export const AyahNo = ({ n }: { n: number }) => <span className={`mk${n > 99 ? ' d3' : ''}`}>{arNum(n)}</span>
/** One ayah as a block: running text, or words with their meaning underneath. */
export function ArabicBlock({ style, text, mark }: { style: string; text: string; mark: React.ReactNode }) {
  if (!isWordStyle(style)) return <div className="q ar"><Arabic style={style} text={text} /> {mark}</div>
  return (
    <div className={`q ar ww${style === 'quran-kids' ? ' kids' : ''}`}>
      {words(style, text).map((w, i) => (
        <span key={i}>{w.ar}<i>{w.mean}</i>{w.note && <em>{w.note}</em>}</span>
      ))}
      <span>{mark}</span>
    </div>
  )
}
export const TajweedKey = () => (
  <div className="tjkey" aria-label="Tajweed colours">
    {Object.values(TAJWEED).map(([c, n]) => <span key={n} className="tj" style={{ ['--c' as string]: c }}>{n}</span>)}
  </div>
)
