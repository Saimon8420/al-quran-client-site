// Every edition alquran.cloud offers (scripts/fetch-editions.mjs), grouped the way the app shows them.
import DATA from '@/data/editions.json'

export type TextType = 'translation' | 'transliteration' | 'tafsir' | 'quran'
export type TextEdition = { id: string; lang: string; type: TextType; en: string; name?: string; rtl?: boolean; kb: number }
export type Recitation = { id: string; lang: string; en: string; name?: string; kbps: number; full?: boolean }

const TEXT = DATA.text as TextEdition[]
export const TRANSLATIONS = TEXT.filter((e) => e.type === 'translation')
export const TRANSLITERATIONS = TEXT.filter((e) => e.type === 'transliteration')
export const TAFSIRS = TEXT.filter((e) => e.type === 'tafsir')
export const RECITERS = (DATA.audio as Recitation[]).filter((e) => !e.full)
export const FULL_RECITERS = (DATA.audio as Recitation[]).filter((e) => e.full)

const textById = new Map(TEXT.map((e) => [e.id, e]))
const audioById = new Map((DATA.audio as Recitation[]).map((e) => [e.id, e]))
export const edition = (id: string) => textById.get(id)
export const recitation = (id: string) => audioById.get(id)

const names = new Intl.DisplayNames(['en'], { type: 'language' })
const NAME: Record<string, string> = { ba: 'Bashkir', ber: 'Amazigh (Berber)', ku: 'Kurdish', ce: 'Chechen' }
export const langName = (code: string) => NAME[code] ?? names.of(code) ?? code
export const editionName = (e: { en: string; name?: string }) => (e.name ? `${e.name} · ${e.en}` : e.en)
/** Short name for a switch: the language, or the translator when two share a language. */
export function shortName(id: string, among: string[]) {
  const e = edition(id)
  if (!e) return id
  const twin = among.some((x) => x !== id && edition(x)?.lang === e.lang)
  return twin ? e.en : langName(e.lang)
}
export const reciterName = (id: string) => {
  const r = recitation(id)
  return r ? r.en + (/-2$/.test(id) ? ' (second recording)' : '') : id
}

const FIRST = ['bn', 'ar', 'en', 'ur', 'hi']
/** Language groups, the most used here first, then A to Z. */
export function byLanguage<T extends { lang: string }>(list: T[]): [string, T[]][] {
  const g = new Map<string, T[]>()
  for (const e of list) g.set(e.lang, [...(g.get(e.lang) ?? []), e])
  const rank = (l: string) => (FIRST.indexOf(l) + 1 || 99)
  return [...g].sort(([a], [b]) => rank(a) - rank(b) || langName(a).localeCompare(langName(b))).map(([l, x]) => [langName(l), x])
}

export const SCRIPTS = [
  { id: 'quran-uthmani', label: 'Uthmani', about: 'The Madani mushaf spelling' },
  { id: 'quran-simple', label: 'Simple', about: 'Modern spelling, all marks' },
  { id: 'quran-simple-enhanced', label: 'Simple enhanced', about: 'Modern spelling with extra marks' },
  { id: 'quran-simple-min', label: 'Simple minimal', about: 'Modern spelling, fewer marks' },
  { id: 'quran-simple-clean', label: 'No marks', about: 'Letters only' },
  { id: 'quran-uthmani-min', label: 'Uthmani minimal', about: 'Uthmani with fewer marks' },
  { id: 'quran-unicode', label: 'Unicode Uthmani', about: 'Khaled Hosny’s text' },
  { id: 'quran-uthmani-quran-academy', label: 'Quran Academy', about: 'Modified Uthmani text' },
]
export const HELPS = [
  { id: 'quran-tajweed', label: 'Tajweed colours', about: 'Each rule in its own colour' },
  { id: 'quran-wordbyword', label: 'Word by word', about: 'English under every word' },
  { id: 'quran-wordbyword-2', label: 'Word by word with pronunciation', about: 'Dr. Shehnaz Shaikh and Kausar Khatri' },
  { id: 'quran-kids', label: 'Kids', about: 'Bigger words, one meaning each' },
  { id: 'quran-corpus-qd', label: 'Grammar', about: 'Meaning and part of speech for every word' },
]
/** Styles that show a meaning under each word, so they need the verse view. */
export const isWordStyle = (id: string) => ['quran-wordbyword', 'quran-wordbyword-2', 'quran-kids', 'quran-corpus-qd'].includes(id)
export const scriptName = (id: string) => [...SCRIPTS, ...HELPS].find((s) => s.id === id)?.label ?? id

/** Fonts that can draw every Quran mark in every text style (checked glyph by glyph). */
/** Every font here has the Quran's marks and stop signs. The few signs a font lacks are drawn in Amiri Quran. */
export const FONT_GROUPS: [group: string, fonts: [name: string, about: string][]][] = [
  ['Easiest to read', [
    ['IndoPak', 'Like Qurans printed in Bangladesh'],
    ['Old Madinah', 'Close to the printed mushaf'],
    ['Scheherazade New', 'Open letters, large marks'],
    ['Noto Naskh Arabic', 'Neat, even marks'],
    ['Google Sans', 'Plain, marks well apart'],
    ['Noto Sans Arabic', 'Plain and modern'],
    ['Harmattan', 'Simple, wide letters'],
  ]],
  ['Mushaf style', [['Amiri Quran', 'Classic, no bold'], ['New Madinah', 'Like today’s Madinah mushaf'], ['Amiri', 'Classic'], ['Turath Naskh', 'Like classic Islamic books']]],
  ['More styles', [['Noto Kufi Arabic', 'Square letters'], ['Lateef', 'Compact'], ['Katibeh', 'Handwritten, no bold']]],
]
export const FONTS = FONT_GROUPS.flatMap(([, l]) => l.map(([n]) => n))

// The same recordings on EveryAyah.com, which lets a web page save them (the main audio server doesn't).
const EVERYAYAH: Record<string, string> = {
  'ar.abdullahbasfar': 'Abdullah_Basfar_192kbps',
  'ar.abdulbasitmurattal': 'Abdul_Basit_Murattal_192kbps',
  'ar.abdulsamad': 'AbdulSamad_64kbps_QuranExplorer.Com',
  'ar.abdurrahmaansudais': 'Abdurrahmaan_As-Sudais_192kbps',
  'ar.shaatree': 'Abu_Bakr_Ash-Shaatree_128kbps',
  'ar.ahmedajamy': 'ahmed_ibn_ali_al_ajamy_128kbps',
  'ar.alafasy': 'Alafasy_128kbps',
  'ar.hanirifai': 'Hani_Rifai_192kbps',
  'ar.husary': 'Husary_128kbps',
  'ar.husarymujawwad': 'Husary_128kbps_Mujawwad',
  'ar.hudhaify': 'Hudhaify_128kbps',
  'ar.ibrahimakhbar': 'Ibrahim_Akhdar_32kbps',
  'ar.mahermuaiqly': 'MaherAlMuaiqly128kbps',
  'ar.muhammadayyoub': 'Muhammad_Ayyoub_128kbps',
  'ar.muhammadjibreel': 'Muhammad_Jibreel_128kbps',
  'ar.minshawi': 'Minshawy_Murattal_128kbps',
  'ar.minshawimujawwad': 'Minshawy_Mujawwad_192kbps',
  'ar.saoodshuraym': 'Saood_ash-Shuraym_64kbps',
  'ar.parhizgar': 'Parhizgar_48kbps',
  'ar.aymanswoaid': 'Ayman_Sowaid_64kbps',
  'en.walk': 'English/Sahih_Intnl_Ibrahim_Walk_192kbps',
  'ur.khan': 'translations/urdu_shamshad_ali_khan_46kbps',
  'fa.hedayatfarfooladvand': 'translations/Fooladvand_Hedayatfar_40Kbps',
}
export const canSave = (reciter: string) => reciter in EVERYAYAH
const pad = (n: number) => String(n).padStart(3, '0')
export const saveUrl = (reciter: string, s: number, n: number) => `https://everyayah.com/data/${EVERYAYAH[reciter]}/${pad(s)}${pad(n)}.mp3`
const CDN = 'https://cdn.islamic.network/quran'
export const ayahAudio = (reciter: string, g: number) => `${CDN}/audio/${recitation(reciter)?.kbps ?? 128}/${reciter}/${g}.mp3`
export const surahAudio = (reciter: string, s: number) => `${CDN}/audio-surah/${recitation(reciter)?.kbps ?? 128}/${reciter}/${s}.mp3`

const OTHER_SCRIPT = /^(ar|ur|fa|ps|sd|ug|ku|ckb|bn|hi|ta|te|ml|ru|bg|tg|tt|kk|ky|zh|ja|ko|th|am|dv|si|ber|he)$/
/** Which text a typed word belongs to, judged by its letters, so an English word isn't looked up in a Bangla translation. */
export function editionForWord(q: string, mine: string[]) {
  const first = (ok: (lang: string) => boolean) => mine.find((id) => ok(edition(id)?.lang ?? ''))
  if (/[\u0980-\u09ff]/.test(q)) return first((l) => l === 'bn') ?? 'bn.bengali'
  if (/[\u0600-\u06ff]/.test(q)) return first((l) => /^(ur|fa|ps|sd|ug|ku|ckb)$/.test(l)) ?? 'quran-simple-clean'
  if (/[a-z]/i.test(q)) return first((l) => !!l && !OTHER_SCRIPT.test(l)) ?? 'en.sahih'
  return mine[0] ?? 'en.sahih'
}
