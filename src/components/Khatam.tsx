import { Link } from 'react-router'
import { juzPages } from '@/lib/quran'

const PETAL = 'M22 0C28-7 40-6.5 47 0C40 6.5 28 7 22 0Z'
const STAR = Array.from({ length: 16 }, (_, i) => {
  const r = i % 2 ? 14.5 : 19, a = (i * Math.PI) / 8
  return `${i ? 'L' : 'M'}${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`
}).join('') + 'Z'
const THREAD = ['var(--red)', 'var(--indigo)', 'var(--teal)']

/** The khatam as 30 flowers: one flower for each juz, one petal for each page. */
export function Khatam({ read, here }: { read: number[]; here: number }) {
  const have = new Set(read)
  return (
    <>
      <div className="bed">
        {Array.from({ length: 30 }, (_, i) => {
          const [from, to] = juzPages(i + 1)
          const n = to - from + 1
          const done = Array.from({ length: n }, (_, k) => have.has(from + k))
          const k = done.filter(Boolean).length
          const colour = THREAD[(i + Math.floor(i / 10)) % 3]
          const label = `Juz ${i + 1}: ${k} of ${n} pages read`
          return (
            <Link key={i} to={`/juz/${i + 1}`} title={label} aria-label={label} className={k === n ? 'full' : undefined}>
              <svg viewBox="-52 -52 104 104" aria-hidden>
                {done.map((on, p) => <path key={p} d={PETAL} transform={`rotate(${(p * 360) / n - 90})`} className={on ? undefined : 'un'} fill={on ? colour : undefined} />)}
                {k === n && <path d={STAR} fill={colour} />}
                {here >= from && here <= to && <circle r="50.5" />}
                <text y="6">{i + 1}</text>
              </svg>
            </Link>
          )
        })}
      </div>
      <div className="key">
        <span><svg viewBox="18 -10 32 20" aria-hidden><path d={PETAL} fill="var(--red)" /></svg>Read</span>
        <span><svg viewBox="18 -10 32 20" aria-hidden><path d={PETAL} fill="none" stroke="var(--ink3)" /></svg>Not yet</span>
        {here > 0 && <span><svg viewBox="-12 -12 24 24" aria-hidden><circle r="9" fill="none" stroke="var(--red)" strokeWidth="2.2" strokeDasharray="3 3" /></svg>You are here</span>}
        <span>Tap a flower to open that juz</span>
      </div>
    </>
  )
}
