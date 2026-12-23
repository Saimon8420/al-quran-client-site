// After `vite build`: write a real HTML page for every surah and juz (plus the main pages),
// each with its own title, description, canonical URL, social tags, structured data and the
// actual Quran text with Bangla and English translation, so search engines can read it.
// Also writes sitemap.xml and robots.txt.
import fs from 'node:fs'
import path from 'node:path'

const SITE = 'https://al-quran-dev.vercel.app'
const DIST = 'dist'
const CACHE = '.cache/quran'
const META = JSON.parse(fs.readFileSync('src/data/quran-meta.json', 'utf8'))
const template = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8')
fs.mkdirSync(CACHE, { recursive: true })

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const ar = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d])
const clean = (s) => s.replace(/^سُورَةُ\s*/, '')

async function getJson(key, url) {
  const f = path.join(CACHE, key + '.json')
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'))
  for (let t = 0; t < 4; t++) {
    try {
      const j = await (await fetch(url)).json()
      if (j.code === 200) {
        fs.writeFileSync(f, JSON.stringify(j.data))
        return j.data
      }
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 800 * (t + 1)))
  }
  throw new Error('fetch failed ' + url)
}

function page(route, { title, description, body, ld }) {
  const url = SITE + route
  let html = template
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(description)}`)
    .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`)
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(title)}`)
    .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(description)}`)
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
    .replace('<!--seo-->', ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x)}</script>`).join(''))
    .replace('<!--app-->', `<div class="ssr" style="max-width:900px;margin:0 auto;padding:24px 16px;font-family:system-ui">${body}</div>`)
  const out = route === '/' ? path.join(DIST, 'index.html') : path.join(DIST, route.slice(1), 'index.html')
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, html)
}

// empty shell used by the service worker, so offline pages don't flash the home page's text
fs.writeFileSync(path.join(DIST, 'app.html'), template.replace('<!--seo-->', '<meta name="robots" content="noindex" />').replace('<!--app-->', '<p style="text-align:center;padding-top:38vh;font-family:system-ui;opacity:.6">Loading…</p>'))

const crumbs = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + item })) })
const nav = `<nav><a href="/">Home</a> · <a href="/cards">Ayah cards</a> · <a href="/search">Search</a></nav>`
const routes = []

// home
const surahLinks = META.surahs.map((s) => `<li><a href="/surah/${s.n}">${s.n}. ${esc(s.en)} — ${esc(s.meaning)} (${s.ayahs} ayahs) <span lang="ar">${esc(clean(s.ar))}</span></a></li>`).join('')
const juzLinks = META.juz.map((_, i) => `<li><a href="/juz/${i + 1}">Juz ${i + 1} (Para ${i + 1})</a></li>`).join('')
page('/', {
  title: 'Al-Quran — Read, listen & share the Quran in Bangla and English',
  description: 'Read the full Quran with Bangla and English translation, listen with follow-along recitation, and share any ayah as a beautiful card. Free, no ads, works offline.',
  body: `<h1>Al-Quran — read, listen and share</h1><p>All 114 surahs with Bangla (Muhiuddin Khan) and English (Saheeh International) translation, recitation, mushaf pages and ayah cards.</p><h2>Surahs</h2><ol>${surahLinks}</ol><h2>Juz</h2><ul>${juzLinks}</ul>`,
  ld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Al-Quran', url: SITE, inLanguage: ['ar', 'bn', 'en'], potentialAction: { '@type': 'SearchAction', target: `${SITE}/search?q={q}`, 'query-input': 'required name=q' } }],
})
routes.push(['/', '1.0', 'weekly'])

// surahs
for (const s of META.surahs) {
  const d = await getJson(`surah-${s.n}`, `https://api.alquran.cloud/v1/surah/${s.n}/editions/quran-uthmani,bn.bengali,en.sahih`)
  const [A, B, E] = d
  const verses = A.ayahs
    .map((a, i) => {
      let t = a.text
      if (a.numberInSurah === 1 && s.n !== 1 && t.replace(/^\uFEFF/, '').startsWith('بِسْمِ')) t = t.replace(/^\uFEFF/, '').split(' ').slice(4).join(' ')
      return `<article id="${a.numberInSurah}"><p lang="ar" dir="rtl">${esc(t)} ﴿${ar(a.numberInSurah)}﴾</p><p lang="bn">${esc(B.ayahs[i].text)}</p><p lang="en">${esc(E.ayahs[i].text)}</p></article>`
    })
    .join('')
  const kind = s.type === 'Meccan' ? 'Makki' : 'Madani'
  const title = `Surah ${s.en} (${clean(s.ar)}) — ${s.meaning} · Bangla & English | Al-Quran`
  const description = `Read Surah ${s.en} (${s.meaning}), surah ${s.n} of the Quran: ${s.ayahs} ayahs, ${kind}, with Bangla and English translation and recitation. Free, no ads, works offline.`
  page(`/surah/${s.n}`, {
    title,
    description,
    body: `${nav}<h1>Surah ${esc(s.en)} — ${esc(s.meaning)}</h1><p><span lang="ar">${esc(clean(s.ar))}</span> · Surah ${s.n} · ${s.ayahs} ayahs · ${kind}</p>${verses}<p>${s.n > 1 ? `<a href="/surah/${s.n - 1}">Previous surah</a> · ` : ''}${s.n < 114 ? `<a href="/surah/${s.n + 1}">Next surah</a>` : ''}</p>`,
    ld: [
      { '@context': 'https://schema.org', '@type': 'Article', headline: `Surah ${s.en} — ${s.meaning}`, inLanguage: ['ar', 'bn', 'en'], url: `${SITE}/surah/${s.n}`, isPartOf: { '@type': 'Book', name: 'The Quran' }, author: { '@type': 'Organization', name: 'Al-Quran' } },
      crumbs([['Home', '/'], [`Surah ${s.en}`, `/surah/${s.n}`]]),
    ],
  })
  routes.push([`/surah/${s.n}`, '0.9', 'monthly'])
}

// juz
for (let j = 1; j <= 30; j++) {
  const [s, a] = META.juz[j - 1]
  const startName = META.surahs[s - 1].en
  const inJuz = META.surahs.filter((x) => {
    const nextStart = META.juz[j] ?? [115, 1]
    return (x.n > s || (x.n === s)) && (x.n < nextStart[0] || (x.n === nextStart[0] && nextStart[1] > 1))
  })
  page(`/juz/${j}`, {
    title: `Juz ${j} (Para ${j}) — Bangla & English | Al-Quran`,
    description: `Read Juz ${j} (Para ${j}) of the Quran, starting at ${startName} ${s}:${a}, with Bangla and English translation and recitation. Free, no ads, works offline.`,
    body: `${nav}<h1>Juz ${j} (Para ${j})</h1><p>Starts at ${esc(startName)} ${s}:${a}.</p><ul>${inJuz.map((x) => `<li><a href="/surah/${x.n}">${x.n}. ${esc(x.en)}</a></li>`).join('')}</ul>`,
    ld: [crumbs([['Home', '/'], [`Juz ${j}`, `/juz/${j}`]])],
  })
  routes.push([`/juz/${j}`, '0.7', 'monthly'])
}

// tools
page('/cards', {
  title: 'Ayah card maker — share any ayah as a beautiful image | Al-Quran',
  description: 'Turn any ayah of the Quran into a designed card for Facebook, WhatsApp or Instagram, or print it. Nakshi Kantha, Jamdani, Zellige, florals and more, with Bangla and English meaning.',
  body: `${nav}<h1>Ayah card maker</h1><p>Pick any ayah, a design and a size — post, story, cover or A4 print — and download a high-quality image.</p>`,
  ld: [crumbs([['Home', '/'], ['Ayah cards', '/cards']])],
})
routes.push(['/cards', '0.8', 'monthly'])
page('/search', {
  title: 'Search the Quran | Al-Quran',
  description: 'Search every ayah of the Quran by word in English or Bangla, or jump to a surah or ayah like 2:255.',
  body: `${nav}<h1>Search the Quran</h1>`,
  ld: [],
})
routes.push(['/search', '0.5', 'monthly'])

// mushaf pages: one small file each, so the app never waits on (or gets refused by) alquran.cloud
const mushaf = Array.from({ length: 604 }, () => [])
for (const s of META.surahs) {
  const [A, B, E] = await getJson(`surah-${s.n}`)
  A.ayahs.forEach((a, i) => {
    let t = a.text
    if (a.numberInSurah === 1 && s.n !== 1 && t.replace(/^\uFEFF/, '').startsWith('بِسْمِ')) t = t.replace(/^\uFEFF/, '').split(' ').slice(4).join(' ')
    mushaf[a.page - 1].push({ s: s.n, n: a.numberInSurah, g: a.number, ar: t, tr: { 'bn.bengali': B.ayahs[i].text, 'en.sahih': E.ayahs[i].text }, page: a.page, juz: a.juz, sajda: !!a.sajda })
  })
}
const total = mushaf.reduce((c, p) => c + p.length, 0)
if (total !== 6236 || mushaf.some((p) => !p.length)) throw new Error(`mushaf pages are incomplete: ${total} ayahs`)
fs.mkdirSync(path.join(DIST, 'data/page'), { recursive: true })
mushaf.forEach((p, i) => fs.writeFileSync(path.join(DIST, 'data/page', `${i + 1}.json`), JSON.stringify(p)))

const today = new Date().toISOString().slice(0, 10)
fs.writeFileSync(
  path.join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes.map(([r, p, c]) => `  <url><loc>${SITE}${r === '/' ? '' : r}</loc><lastmod>${today}</lastmod><changefreq>${c}</changefreq><priority>${p}</priority></url>`).join('\n')}\n</urlset>\n`,
)
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)
console.log(`prerendered ${routes.length} pages + sitemap.xml + robots.txt`)
