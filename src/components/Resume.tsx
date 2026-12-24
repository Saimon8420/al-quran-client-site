import { Link } from 'react-router'
import { Icon } from '@/components/Icon'
import { Stitch } from '@/components/Stitch'
import { SURAHS, juzOf, pageOf, surahAr } from '@/lib/quran'
import { useStore } from '@/lib/store'

/** Takes you back to the ayah you stopped at. */
export function Resume() {
  const last = useStore((s) => s.last)
  const s = last ? SURAHS[last.s - 1] : null
  return (
    <Stitch className="panel resume">
      <div style={{ minWidth: 150 }}>
        <span className="lbl">{s ? 'Continue reading' : 'Start reading'}</span>
        <div style={{ fontSize: 17, fontWeight: 800, marginTop: 2 }}>{s ? `${s.en}, ayah ${last!.a}` : 'Al-Fatiha'}</div>
        <div className="sub" style={{ marginTop: 0 }}>{s ? `Page ${pageOf(last!.s, last!.a)}, juz ${juzOf(last!.s, last!.a)}` : 'The Opening, 7 ayahs'}</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <Link className="btn red" to={last ? `/surah/${last.s}#${last.a}` : '/surah/1'}>{s ? 'Continue' : 'Begin'}</Link>
          <Link className="btn ghost" to={last ? `/page/${pageOf(last.s, last.a)}` : '/page/1'} aria-label="Open in mushaf"><Icon name="book" /></Link>
        </div>
      </div>
      <span className="q" style={{ fontSize: 44, color: 'var(--red)', lineHeight: 2, marginLeft: 'auto' }}>{surahAr(s?.n ?? 1)}</span>
    </Stitch>
  )
}
