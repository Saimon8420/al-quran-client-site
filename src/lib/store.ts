// Everything personal stays in this browser (localStorage). No account, no tracking.
import { useSyncExternalStore } from 'react'
import { SURAHS } from './quran'
import { edition, FONTS, FULL_RECITERS, HELPS, RECITERS, SCRIPTS } from './editions'

export type Settings = {
  translations: string[] // shown under each ayah, in this order
  translit: string | null
  tafsir: string | null
  script: string // Arabic text style
  font: string
  bold: boolean // thicker Arabic letters and marks
  reciter: string // ayah by ayah
  fullReciter: string | null // plays whole surahs as one recording
  panel: boolean // reading settings open beside the text (wide screens)
  arabicSize: number // px at phone width
  theme: 'light' | 'dark'
}
export type State = {
  settings: Settings
  last: { s: number; a: number; at: number } | null
  bookmarks: { s: number; a: number; note?: string; at: number }[]
  pagesRead: number[] // mushaf pages seen in this khatam
  days: Record<string, number> // yyyy-mm-dd -> ayahs read that day
  goal: { months: number; end: string } | null // finish this khatam by that day
}

const KEY = 'alquran:v2'
const DEFAULT: State = {
  settings: { translations: ['bn.bengali', 'en.sahih'], translit: null, tafsir: null, script: 'quran-uthmani', font: 'IndoPak', bold: false, reciter: 'ar.alafasy', fullReciter: null, panel: true, arabicSize: 30, theme: 'light' },
  last: null,
  bookmarks: [],
  pagesRead: [],
  days: {},
  goal: null,
}

const isPlace = (s: unknown, a: unknown) => Number.isInteger(s) && Number.isInteger(a) && SURAHS[(s as number) - 1]?.ayahs >= (a as number) && (a as number) > 0

/** Keep only what is valid, so an old or edited save can never break the app. */
function clean(v: unknown): State {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<State>
  const s = { ...DEFAULT.settings, ...(o.settings ?? {}) }
  const text = (id: unknown, type: string) => (typeof id === 'string' && edition(id)?.type === type ? id : null)
  let trs = (Array.isArray(s.translations) ? s.translations : []).filter((x): x is string => typeof x === 'string')
  // transliteration used to sit among the translations
  const lit = trs.find((x) => edition(x)?.type === 'transliteration')
  trs = [...new Set(trs.filter((x) => edition(x)?.type === 'translation'))]
  return {
    settings: {
      translations: trs,
      translit: text(s.translit, 'transliteration') ?? lit ?? null,
      tafsir: text(s.tafsir, 'tafsir'),
      script: [...SCRIPTS, ...HELPS].some((x) => x.id === s.script) ? s.script : DEFAULT.settings.script,
      font: FONTS.includes(s.font) ? s.font : DEFAULT.settings.font,
      bold: s.bold === true,
      reciter: RECITERS.some((x) => x.id === s.reciter) ? s.reciter : DEFAULT.settings.reciter,
      fullReciter: FULL_RECITERS.some((x) => x.id === s.fullReciter) ? s.fullReciter : null,
      panel: s.panel !== false,
      arabicSize: Math.min(60, Math.max(22, Number(s.arabicSize) || 30)),
      theme: s.theme === 'dark' ? 'dark' : 'light',
    },
    last: o.last && isPlace(o.last.s, o.last.a) ? { s: o.last.s, a: o.last.a, at: Number(o.last.at) || 0 } : null,
    bookmarks: (Array.isArray(o.bookmarks) ? o.bookmarks : []).filter((b) => b && isPlace(b.s, b.a)).map((b) => ({ s: b.s, a: b.a, at: Number(b.at) || 0 })),
    pagesRead: [...new Set((Array.isArray(o.pagesRead) ? o.pagesRead : []).filter((p) => Number.isInteger(p) && p >= 1 && p <= 604))],
    days: Object.fromEntries(Object.entries(o.days ?? {}).filter(([k, n]) => /^\d{4}-\d\d-\d\d$/.test(k) && Number(n) > 0)),
    goal: o.goal && [1, 2, 3].includes(o.goal.months) && /^\d{4}-\d\d-\d\d$/.test(o.goal.end) ? { months: o.goal.months, end: o.goal.end } : null,
  }
}

function read(): State {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null')
    return v ? clean(v) : DEFAULT
  } catch {
    return DEFAULT
  }
}

/** Bookmarks, progress and settings as a small file. */
export const backupFile = () => JSON.stringify({ app: 'al-quran', version: 2, saved: new Date().toISOString(), data: state }, null, 1)
/** Puts a backup back. What is already here is kept: bookmarks, pages and days are joined together. */
export function restore(text: string) {
  let f: { app?: string; data?: unknown }
  try {
    f = JSON.parse(text)
  } catch {
    throw new Error('This is not an Al-Quran backup file.')
  }
  if (f?.app !== 'al-quran' || !f.data) throw new Error('This is not an Al-Quran backup file.')
  const b = clean(f.data)
  update((now) => {
    const days = { ...now.days }
    for (const [k, n] of Object.entries(b.days)) days[k] = Math.max(days[k] ?? 0, n)
    return {
      settings: b.settings,
      last: (b.last?.at ?? 0) > (now.last?.at ?? 0) ? b.last : now.last,
      bookmarks: [...now.bookmarks, ...b.bookmarks.filter((x) => !now.bookmarks.some((y) => y.s === x.s && y.a === x.a))].sort((x, y) => y.at - x.at),
      pagesRead: [...new Set([...now.pagesRead, ...b.pagesRead])],
      days,
      goal: b.goal ?? now.goal,
    }
  })
  return { bookmarks: b.bookmarks.length, pages: b.pagesRead.length }
}

let state: State = typeof localStorage === 'undefined' ? DEFAULT : read()
const subs = new Set<() => void>()
export function update(fn: (s: State) => State) {
  state = fn(state)
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage full or private mode */
  }
  subs.forEach((f) => f())
}
export const useStore = <T,>(pick: (s: State) => T) =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => pick(state),
    () => pick(DEFAULT),
  )

/** The date where the reader is, so reading after Fajr counts for the new day. */
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const today = () => dayKey(new Date())

/** Called when an ayah has been on screen long enough to count as read. */
export function markRead(s: number, a: number, page: number) {
  update((st) => ({
    ...st,
    last: { s, a, at: Date.now() },
    pagesRead: st.pagesRead.includes(page) ? st.pagesRead : [...st.pagesRead, page],
    days: { ...st.days, [today()]: (st.days[today()] ?? 0) + 1 },
  }))
}

export function toggleBookmark(s: number, a: number) {
  update((st) => {
    const has = st.bookmarks.some((b) => b.s === s && b.a === a)
    return { ...st, bookmarks: has ? st.bookmarks.filter((b) => !(b.s === s && b.a === a)) : [{ s, a, at: Date.now() }, ...st.bookmarks] }
  })
}

export function setSettings(p: Partial<Settings>) {
  update((st) => ({ ...st, settings: { ...st.settings, ...p } }))
}

export function streak(days: Record<string, number>) {
  let n = 0
  const d = new Date()
  if (!days[today()]) d.setDate(d.getDate() - 1) // today not read yet: count up to yesterday
  for (;;) {
    const k = dayKey(d)
    if (!days[k]) return n
    n++
    d.setDate(d.getDate() - 1)
  }
}
