// Recitation player: follows along ayah by ayah, with practice controls
// (loop a range, repeat each ayah, speed, and a "my turn" pause after each ayah).
import { useSyncExternalStore } from 'react'
import { audioUrl } from './quran'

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
}
let p: P = { queue: [], i: 0, playing: false, reciter: 'ar.alafasy', repeatEach: 1, loopRange: false, speed: 1, myTurn: false, waiting: false, rep: 0 }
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
function el() {
  if (!audio) {
    audio = new Audio()
    audio.preload = 'auto'
    audio.onended = next
    audio.onerror = () => setP({ playing: false })
  }
  return audio
}
function load() {
  const t = p.queue[p.i]
  if (!t) return
  const a = el()
  a.src = audioUrl(p.reciter, t.g)
  a.playbackRate = p.speed
  a.play().catch(() => setP({ playing: false }))
  // warm the next file so the gap between ayahs is short
  const nx = p.queue[p.i + 1]
  if (nx) fetch(audioUrl(p.reciter, nx.g), { mode: 'no-cors' }).catch(() => {})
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
    setP({ queue, i: start, rep: 0, playing: true, waiting: false, ...(reciter ? { reciter } : {}) })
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
      if (a.src) a.play().catch(() => {})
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
    audio?.pause()
    setP({ queue: [], playing: false, waiting: false })
  },
  set(x: Partial<Pick<P, 'repeatEach' | 'loopRange' | 'speed' | 'myTurn' | 'reciter'>>) {
    setP(x)
    if (x.speed && audio) audio.playbackRate = x.speed
  },
  current: () => (p.playing || p.waiting ? p.queue[p.i] : undefined),
}
