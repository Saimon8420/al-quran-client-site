// @ts-expect-error plain JS module, shared with the prerender script
import { STAR } from './loader-star.js'

export const QuranStar = () => <span className="starbox" dangerouslySetInnerHTML={{ __html: STAR }} />

/** Full-size loader. `lines` adds the outline of the ayahs that are about to appear. */
export function Loader({ text, lines = false }: { text: string; lines?: boolean }) {
  return (
    <>
      <div className="ld" role="status"><QuranStar /><b>{text}</b></div>
      {lines && [62, 78, 48].map((w) => (
        <div key={w} className="gh" aria-hidden><i style={{ width: `${w}%` }} /><i style={{ width: `${w + 14}%` }} /><i style={{ width: `${w - 8}%` }} /></div>
      ))}
    </>
  )
}
export const SmallLoader = ({ text }: { text: string }) => <div className="ld sm" role="status"><QuranStar /><b>{text}</b></div>
