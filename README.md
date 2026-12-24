<div align="center">
  <img src="public/icon-192.png" alt="" width="88" />
  <h1>Al-Quran</h1>
  <p>Read, listen to and share the Quran in Bangla and English. Free, no ads, no account.</p>
  <p><a href="https://al-quran-dev.vercel.app"><b>al-quran-dev.vercel.app</b></a></p>
  <img src="public/og.png" alt="Al-Quran: read, listen and share the Quran in Bangla and English" width="720" />
</div>

## Features

- **Reader:** by surah, juz, hizb, ruku, manzil or page, verse by verse or as flowing text, with any mix of 116 translations in 48 languages, 4 transliterations and 8 tafsirs
- **Arabic your way:** 8 text styles, 14 fonts chosen for clear vowel marks, a bold switch, adjustable size, tajweed colours, and word by word with meaning, pronunciation or grammar
- **Mushaf pages:** the 604 pages of the Madani mushaf with the meaning beside each page; swipe, arrow keys or a slider to turn, listen to a page, save an ayah or make a card from it
- **Recitation:** 37 ayah-by-ayah recordings with the ayah being recited highlighted, and 148 full-surah recordings. Practice options: loop the surah, repeat each ayah, change the speed, or pause after each ayah to say it back
- **Ayah cards:** turn any ayah into an image in 27 designs (illuminated frames, Nakshi Kantha, Jamdani, Zellige, florals and more) and 16 sizes for sharing, wallpapers and print. Text fits itself, and long passages split between ayahs, never inside one
- **Search:** a word in any translation or in Arabic, a surah name, or a reference like `2:255`
- **My Quran:** the khatam as 30 flowers with a petal for each page, a finish-by goal, the days you read and your bookmarks with their text, saved only in the browser
- **Offline:** installs as an app. Text you open is saved, and the Downloads page saves a surah or the whole Quran, text and recitation, and shows and deletes what is stored
- **Backup:** save bookmarks, progress and settings to a file and restore them on another device
- Light and dark mode, on phone, tablet and desktop

## Tech

React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui (Radix), React Router, IndexedDB (`idb-keyval`) and `vite-plugin-pwa`. There is no backend: the browser talks to [alquran.cloud](https://alquran.cloud/api) directly, and no API key is needed.

## Run it

```bash
npm install
npm run dev       # http://localhost:5175
npm run build     # type-check, build, then pre-render the pages for search engines
npm run preview
```

The first build downloads the text of every surah from alquran.cloud and keeps it in `.cache/`, so it needs internet.

## How it is organised

| Path | What it does |
| --- | --- |
| `src/lib/quran.ts` | Loads and caches Quran text; finds juz, pages and rukus |
| `src/lib/editions.ts` | Every translation, tafsir, text style and reciter, from `src/data/editions.json` |
| `src/lib/offline.ts` | Downloads, storage sizes and deleting |
| `src/lib/arabic.ts` | Reads the tajweed and word-by-word texts |
| `src/lib/player.ts` | Recitation player and practice options |
| `src/lib/store.ts` | Settings, progress and bookmarks (localStorage) |
| `src/cards/` | Card designs and the text-fitting engine |
| `src/components/ui/` | Shared shadcn/ui components; change a control's look here |
| `scripts/prerender.mjs` | Writes 148 pages for search engines, the mushaf page and surah files (`data/page/*.json`, `data/surah/*.json`), `sitemap.xml`, `robots.txt` and the offline shell |
| `scripts/fetch-meta.mjs` | Refreshes `src/data/quran-meta.json` (`npm run meta`) |
| `scripts/fetch-editions.mjs` | Checks what the API offers and refreshes `src/data/editions.json` (`npm run editions`) |

The site address is set in `src/lib/quran.ts`, `scripts/prerender.mjs` and `index.html`.

## Credits

- Quran text: [Tanzil Project](https://tanzil.net) (Uthmani), through [alquran.cloud](https://alquran.cloud)
- Translations, tafsirs and other texts: their authors and publishers, through [Al Quran Cloud](https://alquran.cloud); see its [full credits](https://alquran.cloud/contributors)
- Recitation audio: [Islamic Network](https://islamic.network); recitation downloads: [EveryAyah](https://everyayah.com)
- Hadiths on the home page: [hadith-api](https://github.com/fawazahmed0/hadith-api), each linked to its page on [sunnah.com](https://sunnah.com)
- Open Quran icon: based on an icon from IconOven (MIT)

The Quran text and translations belong to their sources and keep their own terms.

## Developer

**Md. Latiful Kabir** · [Portfolio](https://my-portfolio-seven-delta-60.vercel.app/) · [GitHub](https://github.com/Saimon8420)

The fonts are not covered by that licence. They are all under the SIL Open Font License 1.1: IndoPak, Old Madinah and New Madinah by DigitalKhatt, Turath Naskh, and the rest through [Fontsource](https://fontsource.org). The licence texts for the first four are in `public/font-licences`.

Code is released under the [MIT License](LICENSE).
