import NAMES from '../data/surah-names.json' with { type: 'json' }

/**
 * Tab / Google title and description of a surah, in the spelling people actually search for.
 * Used by both the app (Reader.tsx) and scripts/prerender.mjs so the two never differ.
 * @param {{ n: number, en: string, meaning: string, ayahs: number, type: string }} s
 */
export function surahSeo(s) {
  const [en, bn] = NAMES[s.n - 1]
  return {
    title: `Surah ${en} (সূরা ${bn}) Bangla & English | Al-Quran`,
    description: `Read and listen to Surah ${en} (সূরা ${bn}, ${s.en}, "${s.meaning}") with Bangla and English translation. Surah ${s.n}, ${s.ayahs} ayahs, ${s.type === 'Meccan' ? 'Makki' : 'Madani'}. Free, no ads, works offline.`,
  }
}
