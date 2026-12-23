// Recitation player: follows along ayah by ayah, with practice controls
// (loop a range, repeat each ayah, speed, and a "my turn" pause after each ayah).
import { useSyncExternalStore } from 'react'
import { ayahAudio, canSave, saveUrl, surahAudio } from './editions'
import { isSaved, savedAudio } from './offline'

/** One ayah, or a whole surah in one recording (n and g are 0). */
export type Track = { s: number; n: number; g: number }
type P = {
  queue: Track[]
  i: number
  playing: boolean
  reciter: string
  repeatEach: number // times each ayah plays
  loopRange: boolean
  speed: number
  myTurn: boolean // pause after each ayah for the listener to repeat
  waiting: boolean // in "my turn" gap
  rep: number
  full: boolean // whole surahs, one recording each
  err: string
}
let p: P = { queue: [], i: 0, playing: false, reciter: 'ar.alafasy', repeatEach: 1, loopRange: false, speed: 1, myTurn: false, waiting: false, rep: 0, full: false, err: '' }
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
const setP = (x: Partial<P>) => ((p = { ...p, ...x }), emit())
export const usePlayer = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => p,
    () => p,
  )

let audio: HTMLAudioElement | null = null
let gap: ReturnType<typeof setTimeout> | undefined
let blob = '' // object URL of a saved file, released when the next one starts
let spare = '' // second address for the same recording, tried once if the first fails
let turn = 0 // guards against a slow disk read finishing after the listener moved on
function el() {
  if (!audio) {
    audio = new Audio()
    audio.preload = 'auto'
    audio.onended = next
    audio.onerror = () => {
      if (spare && audio) {
        const u = spare
        spare = ''
        start(u)
      } else setP({ playing: false, err: navigator.onLine ? 'This recording didn’t load' : 'You’re offline and this isn’t downloaded' })
    }
  }
  return audio
}
/** The audio element, for the time slider of whole-surah recordings. */
export const audioEl = el

function start(url: string) {
  const a = el()
  a.src = url
  a.playbackRate = p.speed
  a.play().catch((e: Error) => e.name === 'NotAllowedError' && setP({ playing: false }))
}
const online = (t: Track) => (p.full ? surahAudio(p.reciter, t.s) : ayahAudio(p.reciter, t.g))
function load() {
  const t = p.queue[p.i]
  if (!t) return
  const me = ++turn
  if (blob) URL.revokeObjectURL(blob)
  blob = ''
  if (p.err) setP({ err: '' })
  spare = !p.full && canSave(p.reciter) ? saveUrl(p.reciter, t.s, t.n) : ''
  if (!p.full && isSaved(p.reciter, t.s)) {
    savedAudio(p.reciter, t.g).then((u) => {
      if (me !== turn) return u && URL.revokeObjectURL(u)
      blob = u ?? ''
      start(u ?? online(t))
    })
    return
  }
  start(online(t))
  // warm the next file so the gap between ayahs is short
  const nx = p.queue[p.i + 1]
  if (nx && !p.full) fetch(online(nx), { mode: 'no-cors' }).catch(() => {})
}
function next() {
  const advance = () => {
    if (p.rep + 1 < p.repeatEach) return (setP({ rep: p.rep + 1, waiting: false }), load())
    if (p.i + 1 < p.queue.length) return (setP({ i: p.i + 1, rep: 0, waiting: false }), load())
    if (p.loopRange) return (setP({ i: 0, rep: 0, waiting: false }), load())
    setP({ playing: false, waiting: false })
  }
  if (p.myTurn && audio) {
    // leave roughly the ayah's own length for the listener to repeat it
    setP({ waiting: true })
    gap = setTimeout(advance, Math.min(15000, Math.max(2500, (audio.duration || 4) * 1000)))
  } else advance()
}

export const player = {
  play(queue: Track[], start = 0, reciter?: string) {
    clearTimeout(gap)
    setP({ queue, i: start, rep: 0, playing: true, waiting: false, full: false, err: '', ...(reciter ? { reciter } : {}) })
    load()
  },
  /** Whole surahs, one recording each, from this one to the end of the Quran. */
  playFull(s: number, reciter: string) {
    clearTimeout(gap)
    setP({ queue: Array.from({ length: 115 - s }, (_, i) => ({ s: s + i, n: 0, g: 0 })), i: 0, rep: 0, playing: true, waiting: false, full: true, err: '', reciter, myTurn: false, loopRange: false, repeatEach: 1 })
    load()
  },
  toggle() {
    const a = el()
    if (p.playing) {
      clearTimeout(gap)
      a.pause()
      setP({ playing: false, waiting: false })
    } else if (p.queue.length) {
      setP({ playing: true })
      if (a.src && !p.err) a.play().catch(() => {})
      else load()
    }
  },
  step(d: number) {
    const i = Math.max(0, Math.min(p.queue.length - 1, p.i + d))
    clearTimeout(gap)
    setP({ i, rep: 0, playing: true, waiting: false })
    load()
  },
  stop() {
    clearTimeout(gap)
    turn++
    audio?.pause()
    setP({ queue: [], playing: false, waiting: false, err: '' })
  },
  set(x: Partial<Pick<P, 'repeatEach' | 'loopRange' | 'speed' | 'myTurn' | 'reciter'>>) {
    setP(x)
    if (x.speed && audio) audio.playbackRate = x.speed
  },
  current: () => (p.playing || p.waiting ? p.queue[p.i] : undefined),
}
