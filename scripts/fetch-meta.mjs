// Build-time: save surah list + Quran structure (juz/page/ruku/sajda starts) from alquran.cloud,
// so the app works offline from the first load and pre-rendered pages have real names.
import fs from 'node:fs'
const j = async (u) => (await (await fetch('https://api.alquran.cloud/v1/' + u)).json()).data
const meta = await j('meta')
const surahs = meta.surahs.references.map((s) => ({ n: s.number, ar: s.name, en: s.englishName, meaning: s.englishNameTranslation, ayahs: s.numberOfAyahs, type: s.revelationType }))
const refs = (k) => meta[k].references.map((r) => [r.surah, r.ayah])
const out = { surahs, juz: refs('juzs'), pages: refs('pages'), rukus: refs('rukus'), sajdas: meta.sajdas.references.map((r) => [r.surah, r.ayah, r.obligatory]), hizb: refs('hizbQuarters') }
fs.mkdirSync('src/data', { recursive: true })
fs.writeFileSync('src/data/quran-meta.json', JSON.stringify(out))
console.log('surahs', surahs.length, 'juz', out.juz.length, 'pages', out.pages.length, 'rukus', out.rukus.length, 'sajdas', out.sajdas.length)
