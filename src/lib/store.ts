// Everything personal stays in this browser (localStorage). No account, no tracking.
import { useSyncExternalStore } from 'react'

export type Settings = {
  translations: string[]
  reciter: string
  arabicSize: number // px at phone width
  theme: 'light' | 'dark'
}
export type State = {
  settings: Settings
  last: { s: number; a: number; at: number } | null
  bookmarks: { s: number; a: number; note?: string; at: number }[]
  pagesRead: number[] // mushaf pages seen in this khatam
  days: Record<string, number> // yyyy-mm-dd -> ayahs read that day
}

const KEY = 'alquran:v2'
const DEFAULT: State = {
  settings: { translations: ['bn.bengali', 'en.sahih'], reciter: 'ar.alafasy', arabicSize: 30, theme: 'light' },
  last: null,
  bookmarks: [],
  pagesRead: [],
  days: {},
}

function read(): State {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null')
    return v ? { ...DEFAULT, ...v, settings: { ...DEFAULT.settings, ...v.settings } } : DEFAULT
  } catch {
    return DEFAULT
  }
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

export const today = () => new Date().toISOString().slice(0, 10)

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
    const k = d.toISOString().slice(0, 10)
    if (!days[k]) return n
    n++
    d.setDate(d.getDate() - 1)
  }
}
