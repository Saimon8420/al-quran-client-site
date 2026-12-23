<div align="center">
  <img src="public/icon-192.png" alt="" width="88" />
  <h1>Al-Quran</h1>
  <p>Read, listen to and share the Quran in Bangla and English. Free, no ads, no account.</p>
  <p><a href="https://al-quran-dev.vercel.app"><b>al-quran-dev.vercel.app</b></a></p>
  <img src="public/og.png" alt="Al-Quran: read, listen and share the Quran in Bangla and English" width="720" />
</div>

## Features

- **Reader:** all 114 surahs and 30 juz, verse by verse or as flowing text, with up to four translations at once (Bangla, English, transliteration, Urdu) and adjustable Arabic size
- **Mushaf pages:** the 604 pages of the Madani mushaf with the meaning beside each page; swipe, arrow keys or a slider to turn, listen to a page, save an ayah or make a card from it
- **Follow-along recitation:** five reciters, with the ayah being recited highlighted. Practice options: loop the surah, repeat each ayah, change the speed, or pause after each ayah to say it back
- **Ayah cards:** turn any ayah into an image in 19 designs (Nakshi Kantha, Jamdani, Zellige, florals and more) and five sizes, up to 4K. Text fits itself, and long passages split between ayahs, never inside one
- **Search:** a word in English or Bangla, a surah name, or a reference like `2:255`
- **My Quran:** khatam progress, streak, weekly reading and bookmarks, saved only in the browser
- **Offline:** installs as an app; anything opened once works without internet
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
| `src/lib/player.ts` | Recitation player and practice options |
| `src/lib/store.ts` | Settings, progress and bookmarks (localStorage) |
| `src/cards/` | Card designs and the text-fitting engine |
| `src/components/ui/` | Shared shadcn/ui components; change a control's look here |
| `scripts/prerender.mjs` | Writes 147 pages for search engines, the 604 mushaf page files (`data/page/*.json`), `sitemap.xml`, `robots.txt` and the offline shell |
| `scripts/fetch-meta.mjs` | Refreshes `src/data/quran-meta.json` (`npm run meta`) |

The site address is set in `src/lib/quran.ts`, `scripts/prerender.mjs` and `index.html`.

## Credits

- Quran text: [Tanzil Project](https://tanzil.net) (Uthmani), through [alquran.cloud](https://alquran.cloud)
- Translations: Muhiuddin Khan and Zohurul Hoque (Bangla), Saheeh International (English), Fateh Muhammad Jalandhry (Urdu)
- Recitation audio: [Islamic Network](https://islamic.network)

The Quran text and translations belong to their sources and keep their own terms.

## Developer

**Md. Latiful Kabir** · [Portfolio](https://my-portfolio-seven-delta-60.vercel.app/) · [GitHub](https://github.com/Saimon8420)

Code is released under the [MIT License](LICENSE).
