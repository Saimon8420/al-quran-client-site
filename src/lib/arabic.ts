// The API packs its special text styles in its own codes; this turns them into something to draw.
export const TAJWEED: Record<string, [color: string, name: string]> = {
  h: ['#8a8a8a', 'Hamzat wasl'], s: ['#8a8a8a', 'Silent'], l: ['#8a8a8a', 'Lam shamsiyyah'],
  n: ['#2f63d8', 'Normal madd, 2'], p: ['#7c3fc4', 'Permissible madd, 2-4-6'], m: ['#0b2f9e', 'Necessary madd, 6'], o: ['#c0237e', 'Obligatory madd, 4-5'],
  q: ['#d11515', 'Qalqalah'], c: ['#c65a11', 'Ikhfa shafawi'], f: ['#a3458f', 'Ikhfa'], w: ['#3a8f12', 'Idgham shafawi'], i: ['#0a8fa8', 'Iqlab'],
  a: ['#137a4a', 'Idgham with ghunnah'], u: ['#137a4a', 'Idgham without ghunnah'], d: ['#7a7a7a', 'Idgham mutajanisayn'], b: ['#7a7a7a', 'Idgham mutaqaribayn'], g: ['#d9680b', 'Ghunnah, 2'],
}
/** "[h:1468[ٱ]" → pieces of text with their rule. */
export function tajweed(t: string): { t: string; rule?: string }[] {
  const out: { t: string; rule?: string }[] = []
  let at = 0
  for (const m of t.matchAll(/\[([a-z])(?::\d+)?\[([^\]]*)\]/g)) {
    if (m.index > at) out.push({ t: t.slice(at, m.index) })
    out.push({ t: m[2], rule: m[1] })
    at = m.index + m[0].length
  }
  if (at < t.length) out.push({ t: t.slice(at) })
  return out
}

// Buckwalter letters → Arabic, for the grammar text
const FROM = "'|>&<}AbptvjHxd*rzs$SDTZEg_fqklmnhwYyFNKaui~o`{^#:@\"[;,.!-+%]"
const TO = (
  '621 622 623 624 625 626 627 628 629 62a 62b 62c 62d 62e 62f 630 631 632 633 634 635 636 637 638 639 63a 640 641 642 643 644 645 646 647 648 649 64a ' +
  '64b 64c 64d 64e 64f 650 651 652 670 671 653 654 6dc 6df 6e0 6e2 6e3 6e5 6e6 6e8 6ea 6eb 6ec 6ed'
).split(' ').map((h) => String.fromCodePoint(parseInt(h, 16)))
const BW = Object.fromEntries([...FROM].map((c, i) => [c, TO[i]]))
const POS: Record<string, string> = { N: 'Noun', PN: 'Name', ADJ: 'Adjective', V: 'Verb', PRON: 'Pronoun', DEM: 'Pointing word', REL: 'Relative word', P: 'Preposition', T: 'Time', LOC: 'Place', CONJ: 'And / or', SUB: 'Linking word', NEG: 'Negative', ACC: 'Emphasis', INTG: 'Question', COND: 'Condition', RES: 'Restriction', EXP: 'Exception', CERT: 'Certainty', INL: 'Letters', VOC: 'Calling', EMPH: 'Emphasis', AMD: 'Correction', RET: 'Retraction', FUT: 'Future', INC: 'Opening word', PRO: 'Forbidding', PREV: 'Preventive', IMPN: 'Command', AVR: 'Never', ANS: 'Answer', SUP: 'Extra word', EXH: 'Urging', SUR: 'Surprise', INT: 'Explaining', EXL: 'Detail', CIRC: 'While', COM: 'With', EQ: 'Equal', CAUS: 'Cause', REM: 'New sentence', PRP: 'Purpose', IMPV: 'Command' }

export type Word = { ar: string; mean: string; note?: string }
export function words(style: string, t: string): Word[] {
  if (style === 'quran-wordbyword-2') {
    try {
      return (JSON.parse(t) as Record<string, string>[]).map((w) => ({ ar: w.word_arabic, mean: w.word_translation, note: w.word_transliteration }))
    } catch {
      return []
    }
  }
  if (style === 'quran-corpus-qd')
    return t.split('★').filter(Boolean).map((x) => {
      const [bw, mean, gram = ''] = x.split('⚓')
      const tag = gram.trim().split('|')[0]
      return { ar: [...bw].map((c) => BW[c] ?? c).join(''), mean: mean ?? '', note: POS[tag] ?? tag }
    })
  return t.split('$').filter(Boolean).map((x) => {
    const [ar, mean] = x.split('|')
    return { ar, mean: (mean ?? '').replace(/^`/, '') }
  })
}
