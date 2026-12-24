import type { ReactNode } from 'react'
import { Link } from 'react-router'

/** Eight-pointed star: ayah numbers in the mushaf, and numbers in every list. */
export const Star = ({ className, children }: { className?: string; children?: ReactNode }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden><path d="M12 1.5 15.1 4.6 19.4 4.6 19.4 8.9 22.5 12 19.4 15.1 19.4 19.4 15.1 19.4 12 22.5 8.9 19.4 4.6 19.4 4.6 15.1 1.5 12 4.6 8.9 4.6 4.6 8.9 4.6z" />{children}</svg>
)

export const StarNo = ({ n }: { n: number }) => <span className="no"><Star /><i>{n}</i></span>

/** One line in a list of surahs, juz, manzils or sajdas. */
export function ListRow({ n, to, name, sub, ar, now }: { n: number; to: string; name: string; sub: string; ar?: string; now?: boolean }) {
  return (
    <Link to={to} className={`srow${now ? ' now' : ''}`}>
      <StarNo n={n} />
      <span className="srow-t"><b>{name}</b><small>{sub}</small></span>
      {ar && <span className="q">{ar}</span>}
    </Link>
  )
}

/** Stars on the four corners of a framed leaf. */
export const Corners = () => ['tl', 'tr', 'bl', 'br'].map((c) => <Star key={c} className={`star8 ${c}`}><circle cx="12" cy="12" r="2.6" /></Star>)
