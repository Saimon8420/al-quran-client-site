// Everything alquran.cloud offers, checked and written to src/data/editions.json.
// Run with `npm run editions` when they add something new. For each recording it finds the best
// bitrate that really exists; for each text it notes roughly how big the whole Quran is.
import fs from 'node:fs'
import https from 'node:https'

const API = 'https://api.alquran.cloud/v1'
const CDN = 'https://cdn.islamic.network/quran'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
async function json(path) {
  for (let t = 0; t < 6; t++) {
    const r = await fetch(`${API}/${path}`, { signal: AbortSignal.timeout(25000) }).catch(() => null)
    const d = r?.ok && (await r.json().catch(() => null))
    if (d) return d.data
    await wait(900 * (t + 1))
  }
  throw new Error('failed: ' + path)
}
async function pool(items, size, fn) {
  const q = [...items]
  await Promise.all(Array.from({ length: size }, async () => { while (q.length) await fn(q.shift()) }))
}
const agent = new https.Agent({ keepAlive: true, maxSockets: 40 })
const head = (url) =>
  new Promise((done) => {
    const req = https.request(url, { method: 'HEAD', agent }, (r) => (r.resume(), done(r.statusCode)))
    req.setTimeout(8000, () => req.destroy())
    req.on('error', () => done(0))
    req.end()
  })
async function works(url) {
  for (let t = 0; t < 4; t++) {
    const s = await head(url)
    if (s && s < 500 && s !== 429) return s === 200
    await wait(400 * (t + 1))
  }
  throw new Error('no answer: ' + url)
}

const all = await json('edition')
// a few entries are filed under the wrong type at the source
const TYPE = { 'quran-buck': 'transliteration', 'kk.khalifahaltai': 'translation', 'id.jalalayn': 'tafsir', 'ru.kuliev-alsaadi': 'tafsir' }
const name = (e) => (/^[\x20-\x7e]*$/.test(e.name) || e.name === e.englishName ? undefined : e.name.trim())

const text = all.filter((e) => e.format === 'text').map((e) => ({ id: e.identifier, lang: e.language, type: TYPE[e.identifier] ?? e.type, en: e.englishName.trim(), name: name(e), rtl: e.direction === 'rtl' || undefined }))
// size of the whole Quran, scaled up from surah 3
const kb = {}
const groups = []
for (let i = 0; i < text.length; i += 8) groups.push(text.slice(i, i + 8).map((e) => e.id))
const bytes = (d) => Buffer.byteLength(JSON.stringify(d.ayahs.map((a) => a.text)))
const texts = pool(groups, 3, async (ids) => {
  for (const d of await json(`surah/3/editions/${ids.join(',')}`)) {
    if (d.ayahs.length !== 200 || d.ayahs.some((a) => !a.text?.trim())) console.log('! incomplete surah 3:', d.edition.identifier)
    kb[d.edition.identifier] = bytes(d)
  }
  console.log(`text ${Object.keys(kb).length}/${text.length}`)
})
const scale = 22.37 / 1024 // the whole Quran is 22.37 times as long as surah 3

const audio = []
const dead = []
await pool(all.filter((e) => e.format === 'audio'), 14, async (e) => {
  const full = e.type === 'surahbysurah'
  for (const rate of [192, 128, 64, 48, 40, 32]) {
    const base = full ? `${CDN}/audio-surah/${rate}/${e.identifier}` : `${CDN}/audio/${rate}/${e.identifier}`
    const tests = full ? [1, 114] : [1, 262, 6236]
    if ((await Promise.all(tests.map((n) => works(`${base}/${n}.mp3`)))).every(Boolean))
      return audio.push({ id: e.identifier, lang: e.language, en: e.englishName.trim(), name: name(e), kbps: rate, full: full || undefined })
  }
  dead.push(e.identifier)
})
await texts
for (const e of text) e.kb = Math.round(kb[e.id] * scale)
agent.destroy()
audio.sort((a, b) => a.en.localeCompare(b.en) || a.id.localeCompare(b.id))
const line = (l) => l.map((x) => JSON.stringify(x)).join(',\n')
fs.writeFileSync('src/data/editions.json', `{"text":[\n${line(text)}\n],\n"audio":[\n${line(audio)}\n]}\n`)
const count = (l, k) => l.reduce((c, e) => ((c[k(e)] = (c[k(e)] ?? 0) + 1), c), {})
console.log(count(text, (e) => e.type), count(audio, (e) => (e.full ? 'full surah' : 'by ayah')), 'no audio:', dead)
