// Quran data: structure is bundled (src/data/quran-meta.json); text comes from alquran.cloud
// and is kept on the device (IndexedDB) so anything opened once works offline and opens instantly.
import { get, getMany, set, setMany } from 'idb-keyval'
import META from '@/data/quran-meta.json'

export const SITE = 'https://al-quran-dev.vercel.app'
export const API = 'https://api.alquran.cloud/v1'

export type SurahInfo = { n: number; ar: string; en: string; meaning: string; ayahs: number; type: string }
export const SURAHS = META.surahs as SurahInfo[]
/** Arabic name without the word “surah”. */
export const surahAr = (n: number) => SURAHS[n - 1].ar.replace(/^سُورَةُ\s*/, '')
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

/** Where each of the seven weekly parts starts. */
export const MANZIL_START: [number, number][] = [[1, 1], [5, 1], [10, 1], [17, 1], [26, 1], [37, 1], [50, 1]]
export const HIZB_START = META.hizb as [number, number][] // 240 quarters

const arDigits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d])
export const arNum = arDigits

/** Some texts put the Bismillah in front of ayah 1; the app draws it above the surah instead. */
function stripBismillah(s: number, n: number, text: string) {
  if (n !== 1 || s === 1 || s === 9 || /[[|⚓]/.test(text)) return text
  const words = text.replace(/^\uFEFF/, '').split(' ')
  return words.length > 4 && words[0].replace(/[^بسم]/g, '') === 'بسم' ? words.slice(4).join(' ') : text
}

type ApiAyah = { number: number; text: string; numberInSurah: number }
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

export async function fetchJson(path: string) {
  const r = await fetchRetry(`${API}/${path}`)
  if (!r.ok) throw new Error(`Couldn't reach the Quran server (${r.status}).`)
  const j = await r.json()
  if (j.code !== 200) throw new Error(typeof j.data === 'string' ? j.data : 'The Quran server returned an error.')
  return j.data
}

// ---- text, saved one edition and one surah at a time, so changing a translation only loads what is new ----
export const UTHMANI = 'quran-uthmani'
/** Editions that ship with our own site (written by scripts/prerender.mjs), so they never wait for the API. */
export const BUNDLED = ['bn.bengali', 'en.sahih']
const isOurs = (ed: string) => ed === UTHMANI || BUNDLED.includes(ed)

export const textKey = (ed: string, s: number) => `t:${ed}:${s}`
type Section = 'juz' | 'manzil' | 'ruku' | 'hizb'
const API_PATH: Record<Section, string> = { juz: 'juz', manzil: 'manzil', ruku: 'ruku', hizb: 'hizbQuarter' }

const FIRST_G: number[] = []
SURAHS.reduce((c, s) => (FIRST_G.push(c), c + s.ayahs), 1)
/** Number of an ayah in the whole Quran, 1 to 6236. */
export const globalNo = (s: number, n: number) => FIRST_G[s - 1] + n - 1

const own = <T,>(path: string): Promise<T | null> =>
  fetch(path)
    .then((r) => (r.ok ? (r.json() as Promise<T>) : null))
    .catch(() => null)

/** Texts of one surah: { edition: [ayah 1, ayah 2, …] }. */
export async function surahTexts(s: number, eds: string[]): Promise<Record<string, string[]>> {
  const list = [...new Set(eds)]
  const have = await getMany<string[]>(list.map((e) => textKey(e, s))).catch(() => [])
  const out: Record<string, string[]> = {}
  list.forEach((e, i) => have[i] && (out[e] = have[i]!))
  const save = (x: Record<string, string[]>) => {
    Object.assign(out, x)
    setMany(Object.entries(x).map(([e, t]) => [textKey(e, s), t])).catch(() => {})
  }
  if (list.some((e) => !out[e] && isOurs(e))) {
    const d = await own<Record<string, string[]>>(`/data/surah/${s}.json`)
    if (d) save(d)
  }
  const missing = list.filter((e) => !out[e])
  if (missing.length) {
    const data: ApiEdition[] = await fetchJson(`surah/${s}/editions/${missing.join(',')}`)
    save(Object.fromEntries(data.map((d) => [d.edition.identifier, d.ayahs.map((a) => a.text)])))
  }
  return out
}

function ayah(s: number, n: number, script: string, eds: string[], text: (ed: string) => string | undefined): Ayah {
  const tr: Record<string, string> = {}
  for (const e of eds) tr[e] = text(e) ?? ''
  return { s, n, g: globalNo(s, n), ar: stripBismillah(s, n, text(script) ?? ''), tr, page: pageOf(s, n), juz: juzOf(s, n), sajda: isSajda(s, n) }
}

/** One surah in the chosen text style with the chosen editions. */
export async function loadSurah(n: number, eds: string[], script = UTHMANI): Promise<Ayah[]> {
  const t = await surahTexts(n, [script, ...eds])
  return Array.from({ length: SURAHS[n - 1].ayahs }, (_, i) => ayah(n, i + 1, script, eds, (e) => t[e]?.[i]))
}

const STARTS: Record<Section, [number, number][]> = { juz: JUZ_START, manzil: MANZIL_START, ruku: RUKU_START, hizb: HIZB_START }
export const sectionCount = (k: Section) => STARTS[k].length
/** First and last ayah (whole-Quran numbers) of a section. */
export function sectionRange(kind: Section, n: number): [number, number] {
  const at = STARTS[kind], next = at[n]
  return [globalNo(...at[n - 1]), next ? globalNo(...next) - 1 : 6236]
}
export function ayahAt(g: number): [number, number] {
  let s = 114
  while (FIRST_G[s - 1] > g) s--
  return [s, g - FIRST_G[s - 1] + 1]
}

/** A juz, manzil, ruku or quarter hizb. */
export async function loadSection(kind: Section, n: number, eds: string[], script = UTHMANI): Promise<Ayah[]> {
  const [from, to] = sectionRange(kind, n)
  const list = [...new Set([script, ...eds])]
  const surahs = Array.from({ length: ayahAt(to)[0] - ayahAt(from)[0] + 1 }, (_, i) => ayahAt(from)[0] + i)
  const text: Record<string, Record<number, string>> = {}
  if (surahs.length <= 3) {
    for (const s of surahs) {
      const t = await surahTexts(s, list)
      for (const e of list) t[e]?.forEach((x, i) => ((text[e] ??= {})[globalNo(s, i + 1)] = x))
    }
  } else {
    // many short surahs: one request per edition instead of dozens
    for (const e of list) {
      const have = await getMany<string[]>(surahs.map((s) => textKey(e, s))).catch(() => [])
      text[e] = {}
      if (have.length && have.every(Boolean)) surahs.forEach((s, k) => have[k]!.forEach((x, i) => (text[e][globalNo(s, i + 1)] = x)))
      else if (isOurs(e)) {
        const pages = Array.from({ length: pageOf(...ayahAt(to)) - pageOf(...ayahAt(from)) + 1 }, (_, i) => pageOf(...ayahAt(from)) + i)
        for (const p of await Promise.all(pages.map(loadPage))) for (const a of p) text[e][a.g] = e === UTHMANI ? a.ar : a.tr[e]
      } else text[e] = await cached(`x:${kind}:${n}:${e}`, async () => Object.fromEntries((await fetchJson(`${API_PATH[kind]}/${n}/${e}`)).ayahs.map((a: ApiAyah) => [a.number, a.text])))
    }
  }
  return Array.from({ length: to - from + 1 }, (_, i) => ayah(...ayahAt(from + i), script, eds, (e) => text[e]?.[from + i]))
}

// ---- mushaf pages ----
const pages = new Map<number, Ayah[]>()

/** A mushaf page that is already in memory, so turning to it shows no loading state. */
export const peekPage = (n: number) => pages.get(n) ?? null

/** One mushaf page, from our own site. Falls back to alquran.cloud (e.g. in `npm run dev`). */
export async function loadPage(n: number): Promise<Ayah[]> {
  const hit = pages.get(n)
  if (hit) return hit
  const v = await cached(`p:${n}`, async () => (await own<Ayah[]>(`/data/page/${n}.json`)) ?? pageFromSurahs(n))
  pages.set(n, v)
  return v
}
async function pageFromSurahs(n: number) {
  const from = globalNo(...PAGE_START[n - 1]), to = PAGE_START[n] ? globalNo(...PAGE_START[n]) - 1 : 6236
  const out: Ayah[] = []
  for (let s = ayahAt(from)[0]; s <= ayahAt(to)[0]; s++) out.push(...(await loadSurah(s, BUNDLED)).filter((a) => a.g >= from && a.g <= to))
  return out
}

/** Other editions for the ayahs of one mushaf page: { edition: { ayah number: text } }. */
export async function pageTexts(page: Ayah[], eds: string[]) {
  const out: Record<string, Record<number, string>> = Object.fromEntries(eds.map((e) => [e, {}]))
  for (const s of new Set(page.map((a) => a.s))) {
    const t = await surahTexts(s, eds)
    for (const a of page) if (a.s === s) for (const e of eds) out[e][a.g] = stripBismillah(a.s, a.n, t[e]?.[a.n - 1] ?? '')
  }
  return out
}

/** A few ayahs for the card maker and the ayah of the day (exact source text). */
export async function loadRange(s: number, from: number, to: number, eds: string[]) {
  return (await loadSurah(s, eds)).slice(from - 1, to)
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
/** "Al-Baqara 2:255" */
export const place = ([s, a]: readonly [number, number, ...unknown[]]) => `${SURAHS[s - 1].en} ${s}:${a}`
/** First and last mushaf page of a juz. A page shared by two juz belongs to the later one. */
export const juzPages = (j: number): [number, number] => [j === 1 ? 1 : pageOf(...JUZ_START[j - 1]), j === 30 ? 604 : pageOf(...JUZ_START[j]) - 1]
