// Downloads: text goes to IndexedDB (one entry per edition and surah), recitation to Cache Storage.
// A download keeps running while you move around the app, and picks up where it stopped.
import { useSyncExternalStore } from 'react'
import { delMany, entries, keys, set, setMany } from 'idb-keyval'
import { fetchJson, globalNo, SURAHS, surahTexts, textKey } from './quran'
import { edition, saveUrl } from './editions'

const AUDIO = 'recitation-v2'
const audioKey = (r: string, s: number) => `a:${r}:${s}`
const file = (r: string, g: number) => `/saved-audio/${r}/${g}.mp3`
const ALL = SURAHS.map((s) => s.n)

/** Recitation saved in full, as "reciter:surah", so the player knows without asking the disk. */
const saved = new Set<string>()
export const isSaved = (r: string, s: number) => saved.has(`${r}:${s}`)
export async function savedAudio(r: string, g: number): Promise<string | null> {
  const hit = await caches.open(AUDIO).then((c) => c.match(file(r, g))).catch(() => undefined)
  return hit ? URL.createObjectURL(await hit.blob()) : null
}

/** Once per start: note what is saved and clear what earlier versions of the app left behind. */
export async function initOffline() {
  try {
    const all = (await keys()).map(String)
    for (const k of all) if (k.startsWith('a:')) saved.add(k.slice(2))
    const old = all.filter((k) => /^(surah|juz|page|mushaf):/.test(k))
    if (old.length) await delMany(old)
    if ('caches' in window) await Promise.all(['quran-api', 'recitation'].map((c) => caches.delete(c)))
  } catch {
    /* private mode: nothing to keep */
  }
}

// ---- running download ----
export type Job = { label: string; done: number; total: number; state: 'run' | 'done' | 'failed' | 'stopped'; msg?: string }
let job: Job | null = null
let stop: AbortController | null = null
const subs = new Set<() => void>()
const setJob = (j: Job | null) => ((job = j), subs.forEach((f) => f()))
export const useJob = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => job,
    () => job,
  )
export const stopJob = () => stop?.abort()
export const clearJob = () => setJob(null)

export type Plan = { surah: number | 'all'; eds: string[]; reciter: string | null }

async function saveAyah(r: string, s: number, n: number, signal: AbortSignal, cache: Cache): Promise<number> {
  const key = file(r, globalNo(s, n))
  const hit = await cache.match(key)
  if (hit) return +(hit.headers.get('content-length') ?? 0)
  for (let t = 0; ; t++) {
    const res = await fetch(saveUrl(r, s, n), { signal }).catch(() => null)
    if (signal.aborted) throw new DOMException('stopped', 'AbortError')
    if (res?.ok) {
      const b = await res.blob()
      await cache.put(key, new Response(b, { headers: { 'content-type': 'audio/mpeg', 'content-length': String(b.size) } }))
      return b.size
    }
    if (t === 3) throw new Error(navigator.onLine ? 'The recitation server stopped answering.' : 'You are offline.')
    await new Promise((d) => setTimeout(d, 800 * (t + 1)))
  }
}

export async function download(plan: Plan, label: string) {
  if (job?.state === 'run') return
  stop = new AbortController()
  const { signal } = stop
  const list = plan.surah === 'all' ? ALL : [plan.surah]
  const eds = [...new Set(plan.eds)]
  const texts = plan.surah === 'all' ? eds.length : eds.length ? 1 : 0
  const total = texts + (plan.reciter ? list.reduce((c, s) => c + SURAHS[s - 1].ayahs, 0) : 0)
  let done = 0
  const tick = () => setJob({ label, done: ++done, total, state: 'run' })
  setJob({ label, done, total, state: 'run' })
  try {
    if (plan.surah === 'all') {
      const have = new Set((await keys()).map(String))
      for (const e of eds) {
        if (signal.aborted) throw new DOMException('stopped', 'AbortError')
        if (!ALL.every((s) => have.has(textKey(e, s)))) {
          const d: { surahs: { number: number; ayahs: { text: string }[] }[] } = await fetchJson(`quran/${e}`)
          await setMany(d.surahs.map((s) => [textKey(e, s.number), s.ayahs.map((a) => a.text)]))
        }
        tick()
      }
    } else if (eds.length) {
      await surahTexts(plan.surah, eds)
      tick()
    }
    if (plan.reciter) {
      const r = plan.reciter
      const cache = await caches.open(AUDIO)
      for (const s of list) {
        if (isSaved(r, s)) {
          done += SURAHS[s - 1].ayahs - 1
          tick()
          continue
        }
        let n = 1
        let bytes = 0
        await Promise.all(
          Array.from({ length: 4 }, async () => {
            while (n <= SURAHS[s - 1].ayahs) {
              const got = await saveAyah(r, s, n++, signal, cache)
              bytes += got
              tick()
            }
          }),
        )
        await set(audioKey(r, s), bytes)
        saved.add(`${r}:${s}`)
      }
    }
    setJob({ label, done: total, total, state: 'done' })
  } catch (e) {
    const stopped = signal.aborted
    stop.abort() // the other downloads in the batch should not carry on
    const full = (e as Error).name === 'QuotaExceededError'
    setJob({ label, done, total, state: stopped ? 'stopped' : 'failed', msg: full ? 'This device has no space left.' : (e as Error).message })
  }
}

/** About how much a download will take, in bytes. */
export async function estimate(plan: Plan): Promise<number> {
  const share = plan.surah === 'all' ? 1 : (await textShare(plan.surah))
  let sum = plan.eds.reduce((c, e) => c + (edition(e)?.kb ?? 1500) * 1024 * share, 0)
  if (plan.reciter) {
    // measure a few ayahs spread through the text and scale by its length
    const at: [number, number][] = plan.surah === 'all' ? [[2, 30], [2, 255], [6, 60], [12, 40], [26, 100], [37, 80], [56, 40], [78, 20]] : sample(plan.surah)
    const got = await Promise.all(at.map(async ([s, n]) => [+((await fetch(saveUrl(plan.reciter!, s, n), { method: 'HEAD' })).headers.get('content-length') ?? 0), await ayahLength(s, n)]))
    const size = got.reduce((c, x) => c + x[0], 0), chars = got.reduce((c, x) => c + x[1], 0)
    sum += (size / chars) * (plan.surah === 'all' ? 715000 : (await uthmani(plan.surah)).join('').length)
  }
  return sum
}
const uthmani = async (s: number) => (await surahTexts(s, ['quran-uthmani']))['quran-uthmani']
const ayahLength = async (s: number, n: number) => (await uthmani(s))[n - 1].length
const textShare = async (s: number) => (await uthmani(s)).join('').length / 715000
function sample(s: number): [number, number][] {
  const n = SURAHS[s - 1].ayahs
  return [...new Set(Array.from({ length: 8 }, (_, i) => 1 + Math.floor((i * (n - 1)) / 7)))].map((a) => [s, a])
}

// ---- what is on this device ----
export type SavedText = { id: string; surahs: number; bytes: number }
export type SavedAudio = { id: string; surahs: number[]; bytes: number }
export type Saved = { text: SavedText[]; audio: SavedAudio[]; pages: { count: number; bytes: number }; quran: number; total: number }

export async function readSaved(): Promise<Saved> {
  const text = new Map<string, SavedText>(), audio = new Map<string, SavedAudio>()
  const pages = { count: 0, bytes: 0 }
  for (const [k, v] of await entries<string, unknown>()) {
    const [kind, id, s] = String(k).split(':')
    if (kind === 'a') {
      const x = audio.get(id) ?? { id, surahs: [], bytes: 0 }
      x.surahs.push(+s)
      x.bytes += v as number
      audio.set(id, x)
      continue
    }
    const bytes = new Blob([JSON.stringify(v)]).size
    if (kind === 't') {
      const x = text.get(id) ?? { id, surahs: 0, bytes: 0 }
      x.surahs++
      x.bytes += bytes
      text.set(id, x)
    } else if (kind === 'p' || kind === 'x') {
      pages.count += kind === 'p' ? 1 : 0
      pages.bytes += bytes
    }
  }
  const T = [...text.values()].sort((a, b) => b.surahs - a.surahs)
  const A = [...audio.values()].map((x) => ({ ...x, surahs: x.surahs.sort((a, b) => a - b) }))
  const quran = [...T, ...A, pages].reduce((c, x) => c + x.bytes, 0)
  const est = await navigator.storage?.estimate?.().catch(() => null)
  return { text: T, audio: A, pages, quran, total: Math.max(quran, est?.usage ?? 0) }
}

export async function removeText(id: string) {
  await delMany((await keys()).map(String).filter((k) => k.startsWith(`t:${id}:`) || (k.startsWith('x:') && k.endsWith(`:${id}`))))
}
export async function removePages() {
  await delMany((await keys()).map(String).filter((k) => /^[px]:/.test(k)))
}
export async function removeAudio(id: string, surahs: number[]) {
  const cache = await caches.open(AUDIO)
  for (const s of surahs) {
    saved.delete(`${id}:${s}`)
    await delMany([audioKey(id, s)])
    await Promise.all(Array.from({ length: SURAHS[s - 1].ayahs }, (_, i) => cache.delete(file(id, globalNo(s, i + 1)))))
  }
}
/** Files of downloads that were stopped half way; they are not listed anywhere, so offer them up when nothing runs. */
export async function removeLeftovers() {
  const cache = await caches.open(AUDIO)
  const whole = new Set<string>()
  for (const k of saved) {
    const [r, s] = k.split(':')
    for (let n = 1; n <= SURAHS[+s - 1].ayahs; n++) whole.add(file(r, globalNo(+s, n)))
  }
  for (const req of await cache.keys()) if (!whole.has(new URL(req.url).pathname)) await cache.delete(req)
}
export const size = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : b < 1024 ** 3 ? `${(b / 1024 / 1024).toFixed(b < 1e7 ? 1 : 0)} MB` : `${(b / 1024 ** 3).toFixed(1)} GB`)
