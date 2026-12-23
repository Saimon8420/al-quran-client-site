// Quran data: structure is bundled (src/data/quran-meta.json); text comes from alquran.cloud
// and is kept on the device (IndexedDB) so anything opened once works offline and opens instantly.
import { get, set } from 'idb-keyval'
import META from '@/data/quran-meta.json'

export const SITE = 'https://al-quran-dev.vercel.app'
export const API = 'https://api.alquran.cloud/v1'

export type SurahInfo = { n: number; ar: string; en: string; meaning: string; ayahs: number; type: string }
export const SURAHS = META.surahs as SurahInfo[]
export const JUZ_START = META.juz as [number, number][]
export const PAGE_START = META.pages as [number, number][]
export const RUKU_START = META.rukus as [number, number][]
export const SAJDAS = META.sajdas as [number, number, boolean][]

export type Ayah = {
  s: number // surah
  n: number // number in surah
  g: number // global number (1..6236), used for audio
  ar: string
  tr: Record<string, string> // edition id -> text
  page: number
  juz: number
  sajda: boolean
}

export const TRANSLATIONS = [
  { id: 'bn.bengali', label: 'বাংলা · Muhiuddin Khan', short: 'বাংলা', lang: 'bn' },
  { id: 'bn.hoque', label: 'বাংলা · Zohurul Hoque', short: 'বাংলা (Hoque)', lang: 'bn' },
  { id: 'en.sahih', label: 'English · Saheeh International', short: 'English', lang: 'en' },
  { id: 'en.transliteration', label: 'Transliteration', short: 'Transliteration', lang: 'en' },
  { id: 'ur.jalandhry', label: 'اردو · Jalandhry', short: 'Urdu', lang: 'ur' },
]

export const RECITERS = [
  { id: 'ar.alafasy', label: 'Mishary Alafasy' },
  { id: 'ar.abdurrahmaansudais', label: 'Abdurrahman As-Sudais' },
  { id: 'ar.husary', label: 'Mahmoud Khalil Al-Husary' },
  { id: 'ar.minshawi', label: 'Mohamed Siddiq Al-Minshawi' },
  { id: 'ar.saoodshuraym', label: 'Saood Ash-Shuraym' },
]

export const audioUrl = (reciter: string, g: number) => `https://cdn.islamic.network/quran/audio/128/${reciter}/${g}.mp3`

const arDigits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d])
export const arNum = arDigits

/** Remove the Bismillah the source prefixes to ayah 1 of every surah except Al-Fatiha (and At-Tawbah has none). */
function stripBismillah(s: number, n: number, text: string) {
  if (n !== 1 || s === 1) return text
  const t = text.replace(/^\uFEFF/, '')
  return t.startsWith('بِسْمِ') ? t.split(' ').slice(4).join(' ') : t
}

type ApiAyah = { number: number; text: string; numberInSurah: number; page: number; juz: number; sajda: boolean | object; surah?: { number: number } }
type ApiEdition = { edition: { identifier: string }; ayahs: ApiAyah[] }

async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = await get<T>(key).catch(() => undefined)
  if (hit) return hit
  const v = await load()
  set(key, v).catch(() => {})
  return v
}

// alquran.cloud refuses bursts of requests, and the browser reports that as a plain network
// failure, so wait a moment and try again before giving up.
async function fetchRetry(url: string) {
  for (let t = 0; ; t++) {
    const r = await fetch(url).catch(() => null)
    if (r && r.status !== 429 && r.status < 500) return r
    if (!navigator.onLine) throw new Error('You seem to be offline.')
    if (t === 3) throw new Error("Couldn't reach the Quran server. Please try again in a moment.")
    await new Promise((done) => setTimeout(done, 700 * (t + 1)))
  }
}

async function fetchJson(path: string) {
  const r = await fetchRetry(`${API}/${path}`)
  if (!r.ok) throw new Error(`Couldn't reach the Quran server (${r.status}).`)
  const j = await r.json()
  if (j.code !== 200) throw new Error(typeof j.data === 'string' ? j.data : 'The Quran server returned an error.')
  return j.data
}

function merge(eds: ApiEdition[], surahOf?: (a: ApiAyah) => number): Ayah[] {
  const [base, ...rest] = eds
  return base.ayahs.map((a, i) => {
    const s = a.surah?.number ?? surahOf?.(a) ?? 0
    const tr: Record<string, string> = {}
    for (const e of rest) tr[e.edition.identifier] = e.ayahs[i]?.text ?? ''
    return { s, n: a.numberInSurah, g: a.number, ar: stripBismillah(s, a.numberInSurah, base.ayahs[i].text), tr, page: a.page, juz: a.juz, sajda: !!a.sajda }
  })
}

/** One surah with the chosen translations. */
export function loadSurah(n: number, eds: string[]): Promise<Ayah[]> {
  const list = ['quran-uthmani', ...eds]
  return cached(`surah:${n}:${list.join(',')}`, async () => {
    const data: ApiEdition[] = await fetchJson(`surah/${n}/editions/${list.join(',')}`)
    return merge(data, () => n)
  })
}

/** A juz or a mushaf page: these endpoints take one edition at a time. */
export function loadSection(kind: 'juz' | 'page', n: number, eds: string[]): Promise<Ayah[]> {
  const list = ['quran-uthmani', ...eds]
  return cached(`${kind}:${n}:${list.join(',')}`, async () => {
    const data = await Promise.all(list.map((e) => fetchJson(`${kind}/${n}/${e}`).then((d) => ({ edition: { identifier: e }, ayahs: d.ayahs }))))
    return merge(data as ApiEdition[])
  })
}

/** Translations that ship with our own mushaf page files (written by scripts/prerender.mjs). */
export const BUNDLED = ['bn.bengali', 'en.sahih']
const pages = new Map<number, Ayah[]>()

/** A mushaf page that is already in memory, so turning to it shows no loading state. */
export const peekPage = (n: number) => pages.get(n) ?? null

/** One mushaf page, from our own site. Falls back to alquran.cloud (e.g. in `npm run dev`). */
export async function loadPage(n: number): Promise<Ayah[]> {
  const hit = pages.get(n)
  if (hit) return hit
  const v = await cached(`mushaf:${n}`, async () => {
    const own = await fetch(`/data/page/${n}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<Ayah[]>) : null))
      .catch(() => null)
    return own ?? loadSection('page', n, BUNDLED)
  })
  pages.set(n, v)
  return v
}

/** Text of one page in a translation we don't ship, by global ayah number. */
export async function loadPageEdition(n: number, ed: string): Promise<Record<number, string>> {
  return cached(`page:${n}:only:${ed}`, async () => {
    const d: { ayahs: ApiAyah[] } = await fetchJson(`page/${n}/${ed}`)
    return Object.fromEntries(d.ayahs.map((a) => [a.number, a.text]))
  })
}

/** A few ayahs for the card maker (exact source text). */
export async function loadRange(s: number, from: number, to: number, eds: string[]) {
  const all = await loadSurah(s, eds)
  return all.filter((a) => a.n >= from && a.n <= to)
}

export type Hit = { s: number; n: number; text: string }
export async function search(q: string, edition: string): Promise<Hit[]> {
  const d = await fetchJson(`search/${encodeURIComponent(q)}/all/${edition}`).catch((e) => {
    if (String(e.message).includes('404') || String(e.message).toLowerCase().includes('not')) return { matches: [] }
    throw e
  })
  return (d.matches ?? []).map((m: { surah: { number: number }; numberInSurah: number; text: string }) => ({ s: m.surah.number, n: m.numberInSurah, text: m.text }))
}

/** Where things are, from the bundled structure. */
export const surahOfPage = (p: number) => PAGE_START[p - 1][0]
export function pageOf(s: number, a: number) {
  let lo = 0
  for (let i = 0; i < PAGE_START.length; i++) {
    const [ps, pa] = PAGE_START[i]
    if (ps < s || (ps === s && pa <= a)) lo = i
    else break
  }
  return lo + 1
}
export function juzOf(s: number, a: number) {
  let j = 0
  for (let i = 0; i < JUZ_START.length; i++) {
    const [js, ja] = JUZ_START[i]
    if (js < s || (js === s && ja <= a)) j = i
    else break
  }
  return j + 1
}
export const rukusOf = (s: number) => RUKU_START.filter(([rs]) => rs === s).map(([, a]) => a)
export const isSajda = (s: number, a: number) => SAJDAS.some(([ss, sa]) => ss === s && sa === a)

/** "2:255", "2 255", "baqarah", "al-kahf" → where to go. */
export function parseQuery(q: string): { s: number; a?: number } | null {
  const m = q.trim().match(/^(\d{1,3})\s*[:.\s]\s*(\d{1,3})$/)
  if (m) {
    const s = +m[1], a = +m[2]
    if (s >= 1 && s <= 114 && a >= 1 && a <= SURAHS[s - 1].ayahs) return { s, a }
  }
  if (/^\d{1,3}$/.test(q.trim())) {
    const s = +q.trim()
    if (s >= 1 && s <= 114) return { s }
  }
  const norm = (x: string) => x.toLowerCase().replace(/^(al|an|ar|as|at|ad|adh|ash|az)[-\s']*/, '').replace(/[^a-z]/g, '')
  const k = norm(q)
  if (k.length < 3) return null
  const hit = SURAHS.find((s) => norm(s.en) === k) ?? SURAHS.find((s) => norm(s.en).startsWith(k)) ?? SURAHS.find((s) => s.meaning.toLowerCase().includes(q.toLowerCase().trim()))
  return hit ? { s: hit.n } : null
}
