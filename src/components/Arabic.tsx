import { isWordStyle } from '@/lib/editions'
import { TAJWEED, tajweed, words } from '@/lib/arabic'

/** Arabic in whichever text style was chosen, as running text. */
export function Arabic({ style, text }: { style: string; text: string }) {
  if (style !== 'quran-tajweed') return text
  return tajweed(text).map((p, i) => (p.rule ? <span key={i} className="tj" title={TAJWEED[p.rule]?.[1]} style={{ ['--c' as string]: TAJWEED[p.rule]?.[0] }}>{p.t}</span> : p.t))
}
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
