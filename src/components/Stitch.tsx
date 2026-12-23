import { useEffect, useRef, type ReactNode, type HTMLAttributes } from 'react'
/** A block framed by real two-thread kantha stitching (red + indigo running stitch). */
export function Stitch({ children, className = '', ...rest }: { children: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const el = ref.current, s = svg.current
    if (!el || !s) return
    const draw = () => {
      const w = el.offsetWidth, h = el.offsetHeight
      s.setAttribute('viewBox', `0 0 ${w} ${h}`)
      const r = (ins: number, col: string, dash: string, off: number, sw: number) =>
        `<rect x="${ins}" y="${ins}" width="${Math.max(0, w - 2 * ins)}" height="${Math.max(0, h - 2 * ins)}" rx="${Math.max(4, 16 - ins / 2)}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${dash}" stroke-dashoffset="${off}"/>`
      s.innerHTML = `<g style="filter:drop-shadow(0 .6px 0 #0000002a)">${r(6, 'var(--red)', '5 6', 0, 2)}${r(11, 'var(--indigo)', '3.5 5', 2, 1.7)}</g>`
    }
    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={ref} className={`stitch ${className}`} {...rest}>
      <svg ref={svg} className="st" aria-hidden />
      {children}
    </div>
  )
}
export const Seal = ({ size = 38 }: { size?: number }) => (
  <span className="seal" style={{ width: size, height: size, fontSize: size * 0.53 }} aria-hidden>
    ق
  </span>
)
